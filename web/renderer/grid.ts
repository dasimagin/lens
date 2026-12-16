// Two orthogonal lines per meter, from -50 to +50 on the XY plane.
const radius = 50;
export const gridVertices = 4 * (2 * radius + 1);
export const gridShader = `
  @group(0) @binding(0) var<uniform> matrix:mat4x4f;
  struct Vertex {
    @builtin(position) pos:vec4f,
    @location(0) color:vec3f
  }
  @vertex fn vs(@builtin(vertex_index) i:u32) -> Vertex {
    let offset = i32(i / 4u) - ${radius};
    let end = select(-${radius}.0, ${radius}.0, (i & 1u) != 0u);
    let p = vec2f(end, f32(offset));
    let xy = select(p, p.yx, (i & 2u) != 0u);
    let color = select(vec3f(.14,.16,.19), vec3f(.23,.26,.31), offset % 5 == 0);
    return Vertex(matrix * vec4f(xy, 0, 1), color);
  }
  @fragment fn fs(v:Vertex) -> @location(0) vec4f {
    return vec4f(v.color,1);
  }
`;
