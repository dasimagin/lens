import type { Camera } from "./camera";

const colors = ["#ff7772", "#80d9a0", "#7fb3ff"];
const size = 88;

export function drawAxes(canvas: HTMLCanvasElement, camera: Camera) {
  const pixels = Math.round(size * devicePixelRatio);
  if (canvas.width !== pixels || canvas.height !== pixels) {
    canvas.width = pixels;
    canvas.height = pixels;
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(pixels / size, 0, 0, pixels / size, pixels / 2, pixels / 2);
  ctx.clearRect(-size / 2, -size / 2, size, size);
  const rotation = camera.rotation();
  ctx.lineWidth = 1.8;
  ctx.font = "600 10px system-ui";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  for (const i of [0, 1, 2].sort(
    (a, b) => rotation[a * 4 + 2] - rotation[b * 4 + 2],
  )) {
    const x = rotation[i * 4] * 32,
      y = -rotation[i * 4 + 1] * 32;
    ctx.strokeStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111419";
    ctx.fillText("XYZ"[i], x, y);
  }
}
