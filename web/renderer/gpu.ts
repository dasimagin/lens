import { gridShader, gridVertices } from "./grid";
import { marker } from "../tape/markers";
import type { Sample } from "../tape/format";
import type { Camera } from "./camera";

export type Layer = { sample: Sample; line: boolean };
let shared: Promise<Renderer> | undefined;
export function renderer() {
  return (shared ??= create());
}
async function create() {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter)
    throw Error(
      "WebGPU unavailable. Open Lens in a browser with hardware acceleration.",
    );
  const device = await adapter.requestDevice();
  device.lost.then(() => {
    shared = undefined;
  });
  return new Renderer(device, navigator.gpu.getPreferredCanvasFormat());
}

class Renderer {
  private pipelines = new Map<string, GPURenderPipeline>();
  private buffers = new WeakMap<
    Sample["bytes"],
    ReturnType<Renderer["upload"]>
  >();
  constructor(
    readonly device: GPUDevice,
    readonly format: GPUTextureFormat,
  ) {}
  pipeline(dim: 2 | 3, kind: GPUPrimitiveTopology) {
    const key = dim + kind;
    const cached = this.pipelines.get(key);
    if (cached) return cached;
    const grid = kind === "line-list";
    const sprite = kind === "triangle-list";
    const shader = this.device.createShaderModule({
      code: grid
        ? gridShader
        : `
      struct Camera { matrix:mat4x4f, pixel:vec2f }
      @group(0) @binding(0) var<uniform> camera:Camera;
      struct Vertex {
        @builtin(position) pos:vec4f,
        @location(0) color:vec4f,
        @location(1) uv:vec2f
      }
      @vertex fn vs(@location(0) p:vec${dim}f, @location(1) c:vec4f,
                     @builtin(vertex_index) i:u32) -> Vertex {
        var v:Vertex;
        v.pos=camera.matrix*vec4f(p,${dim === 2 ? "0.0," : ""}1.0);
        v.color=c;
        ${
          sprite
            ? `
          let corners=array(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));
          v.uv=corners[i];
          v.pos+=vec4f(v.uv*camera.pixel*6,0,0);
        `
            : ""
        }
        return v;
      }
      @fragment fn fs(v:Vertex)->@location(0) vec4f {
        if(dot(v.uv,v.uv)>1){discard;}
        return v.color;
      }`,
    });
    const stepMode = sprite ? "instance" : "vertex";
    const pipeline = this.device.createRenderPipeline({
      layout: "auto",
      vertex: {
        module: shader,
        entryPoint: "vs",
        buffers: grid
          ? []
          : [
              {
                arrayStride: dim * 4,
                stepMode,
                attributes: [
                  {
                    shaderLocation: 0,
                    offset: 0,
                    format: dim === 2 ? "float32x2" : "float32x3",
                  },
                ],
              },
              {
                arrayStride: 4,
                stepMode,
                attributes: [
                  { shaderLocation: 1, offset: 0, format: "unorm8x4" },
                ],
              },
            ],
      },
      fragment: {
        module: shader,
        entryPoint: "fs",
        targets: [{ format: this.format }],
      },
      primitive: { topology: kind },
      depthStencil: {
        format: "depth24plus",
        depthWriteEnabled: !grid,
        depthCompare: "less-equal",
      },
    });
    this.pipelines.set(key, pipeline);
    return pipeline;
  }
  private upload(sample: Sample, dim: 2 | 3) {
    const { positions, colors, count } = marker(sample.bytes, dim);
    const buffer = (
      view: Float32Array<ArrayBuffer> | Uint8Array<ArrayBuffer>,
    ) => {
      const gpu = this.device.createBuffer({
        size: Math.max(4, view.byteLength),
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.VERTEX,
      });
      this.device.queue.writeBuffer(gpu, 0, view);
      return gpu;
    };
    return { positions: buffer(positions), colors: buffer(colors), count };
  }
  geometry(sample: Sample, dim: 2 | 3) {
    let value = this.buffers.get(sample.bytes);
    if (!value) {
      value = this.upload(sample, dim);
      this.buffers.set(sample.bytes, value);
    }
    return value;
  }
}

export function viewport(renderer: Renderer, canvas: HTMLCanvasElement) {
  const { device, format } = renderer;
  const context = canvas.getContext("webgpu")!;
  context.configure({ device, format });
  const uniform = device.createBuffer({
    size: 80,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const groups = new Map<GPURenderPipeline, GPUBindGroup>();
  let depth: GPUTexture | undefined;
  function draw(camera: Camera, layers: Layer[], grid: boolean) {
    const ratio = window.devicePixelRatio;
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio)),
      height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (!depth || width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
      depth?.destroy();
      depth = device.createTexture({
        size: [width, height],
        format: "depth24plus",
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
    }
    device.queue.writeBuffer(uniform, 0, camera.matrix(width, height));
    device.queue.writeBuffer(
      uniform,
      64,
      new Float32Array([(2 * ratio) / width, (2 * ratio) / height]),
    );
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: context.getCurrentTexture().createView(),
          loadOp: "clear",
          storeOp: "store",
          clearValue: [0.062, 0.069, 0.083, 1],
        },
      ],
      depthStencilAttachment: {
        view: depth.createView(),
        depthClearValue: 1,
        depthLoadOp: "clear",
        depthStoreOp: "discard",
      },
    });
    function bind(pipeline: GPURenderPipeline) {
      let group = groups.get(pipeline);
      if (!group) {
        group = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: { buffer: uniform } }],
        });
        groups.set(pipeline, group);
      }
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, group);
    }
    if (grid && camera.dim === 3) {
      bind(renderer.pipeline(3, "line-list"));
      pass.draw(gridVertices);
    }
    for (const { sample, line } of layers) {
      const { positions, colors, count } = renderer.geometry(
        sample,
        camera.dim,
      );
      if (!count) continue;
      const sprite = !line && count === 1;
      const pipeline = renderer.pipeline(
        camera.dim,
        line ? "line-strip" : sprite ? "triangle-list" : "point-list",
      );
      bind(pipeline);
      pass.setVertexBuffer(0, positions);
      pass.setVertexBuffer(1, colors);
      pass.draw(sprite ? 3 : count);
    }
    pass.end();
    device.queue.submit([encoder.finish()]);
  }
  return {
    draw,
    dispose() {
      depth?.destroy();
      uniform.destroy();
      context.unconfigure();
    },
  };
}
