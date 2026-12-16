import { mat4 } from "gl-matrix";

export class Camera {
  yaw = -1.15;
  pitch = 0.83;
  zoom = 1;
  x = 0;
  y = 0;
  constructor(readonly dim: 2 | 3) {}
  rotation() {
    const result = mat4.create();
    mat4.rotateX(result, result, this.pitch - Math.PI / 2);
    mat4.rotateZ(result, result, this.yaw + Math.PI / 2);
    return result;
  }
  matrix(width: number, height: number) {
    const extent = 19 / this.zoom;
    const aspect = width / height;
    const sx = extent * Math.max(1, aspect),
      sy = extent * Math.max(1, 1 / aspect);
    const projection = mat4.orthoZO(mat4.create(), -sx, sx, -sy, sy, 0.1, 500);
    mat4.translate(projection, projection, [this.x, this.y, -150]);
    if (this.dim === 3) {
      mat4.multiply(projection, projection, this.rotation());
    }
    return projection as Float32Array<ArrayBuffer>;
  }
}

export function controls(
  canvas: HTMLCanvasElement,
  camera: Camera,
  draw: () => void,
  save?: () => void,
) {
  const { dim } = camera;
  const update = () => {
    draw();
    save?.();
  };
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    if (dim === 3 && e.buttons === 1 && !e.shiftKey) {
      camera.yaw += e.movementX * 0.006;
      camera.pitch = Math.max(
        0.02,
        Math.min(1.57, camera.pitch - e.movementY * 0.006),
      );
    } else {
      const scale =
        38 / (camera.zoom * Math.min(canvas.clientHeight, canvas.clientWidth));
      camera.x += scale * e.movementX;
      camera.y -= scale * e.movementY;
    }
    update();
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onwheel = (e) => {
    e.preventDefault();
    camera.zoom = Math.max(
      0.05,
      Math.min(200, camera.zoom * Math.exp(-e.deltaY * 0.001)),
    );
    update();
  };
  canvas.ondblclick = () => {
    Object.assign(camera, new Camera(dim));
    update();
  };
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  draw();
  return () => {
    observer.disconnect();
    canvas.onpointerdown =
      canvas.onpointermove =
      canvas.onwheel =
      canvas.ondblclick =
      canvas.oncontextmenu =
        null;
  };
}
