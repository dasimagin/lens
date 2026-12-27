import { memo, useLayoutEffect, useRef } from "react";
import { ticks, type Range } from "./ruler";

function context(canvas: HTMLCanvasElement, width: number, height: number) {
  const ratio = window.devicePixelRatio;
  if (canvas.width !== Math.round(width * ratio))
    canvas.width = Math.round(width * ratio);
  if (canvas.height !== Math.round(height * ratio))
    canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return ctx;
}

export const RulerCanvas = memo(function RulerCanvas({
  range,
  width,
}: {
  range: Range;
  width: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = context(ref.current!, width, 28);
    if (!range.span || !width) return;
    ctx.font = "10px system-ui";
    for (const { x, label, fine } of ticks(range, width)) {
      const height = label ? 9 : fine ? 3 : 5;
      ctx.fillStyle = label ? "#9099a7" : fine ? "#454b55" : "#656d79";
      ctx.fillRect(Math.round(x), 22 - height, 1, height);
      if (!label) continue;
      const w = ctx.measureText(label).width;
      ctx.fillStyle = "#afb6c1";
      if (x + w + 4 < width) ctx.fillText(label, x + 3, 13);
    }
  }, [width, range]);
  return <canvas ref={ref} />;
});
