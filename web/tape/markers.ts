import { check } from "./format";

export function dimension(type: string) {
  if (type === "lens.Points3D" || type === "lens.LineStrip3D") return 3;
  if (type === "lens.Points2D" || type === "lens.LineStrip2D") return 2;
}

export function marker(bytes: Uint8Array<ArrayBuffer>, dim: 2 | 3) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const table = view.getUint32(0, true);
  const fields = table - view.getInt32(table, true);
  check(view.getUint16(fields, true) >= 8, "Missing marker attributes");
  function vector(slot: number, stride: number) {
    const field = view.getUint16(fields + 4 + slot * 2, true);
    check(field >= 4);
    const offset = table + field;
    const start = offset + view.getUint32(offset, true);
    const count = view.getUint32(start, true);
    const end = start + 4 + count * stride;
    check(end <= bytes.length, "Truncated marker vector");
    return bytes.subarray(start + 4, end);
  }
  const xyz = vector(0, dim * 4);
  const colors = vector(1, 4);
  check(xyz.length === colors.length * dim, "Marker attribute counts differ");
  // Unaligned external messages can still be uploaded as raw bytes.
  const positions =
    xyz.byteOffset % 4 === 0
      ? new Float32Array(xyz.buffer, xyz.byteOffset, xyz.length / 4)
      : xyz;
  return { positions, colors, count: colors.length / 4 };
}
