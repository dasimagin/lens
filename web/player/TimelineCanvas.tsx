import { memo, useLayoutEffect, useRef } from "react";
import { clamp, fraction, ticks, type Range } from "./ruler";
import type { Recording, WindowData } from "../tape/recording";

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

const row = 23;
type RowsProps = {
  tape: Recording;
  data?: WindowData;
  range: Range;
  width: number;
};
export const TopicRows = memo(function TopicRows({
  tape,
  data,
  range,
  width,
}: RowsProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const drawer = canvas.parentElement!;
    function draw() {
      const height = drawer.clientHeight;
      const ctx = context(canvas, width, height);
      if (!width) return;
      const start = data ? clamp(fraction(range, data.start), 1) * width : 0;
      const end = data ? clamp(fraction(range, data.end), 1) * width : 0;
      ctx.fillStyle = "#0f111580";
      ctx.fillRect(0, 0, start, height);
      ctx.fillRect(end, 0, width - end, height);
      ctx.fillStyle = "#ffffff0d";
      for (const tick of ticks(range, width))
        if (tick.label) ctx.fillRect(Math.round(tick.x), 0, 1, height);
      const top = drawer.scrollTop;
      for (
        let i = Math.max(0, Math.floor(top / row));
        i < tape.tracks.length && i * row < top + height;
        i++
      ) {
        const y = i * row - top;
        ctx.fillStyle = "#ffffff0a";
        ctx.fillRect(0, y, width, 1);
        if (!data) continue;
        ctx.fillStyle = "#a1c2da";
        let last = -1;
        for (const sample of data.rows.get(tape.tracks[i].id) ?? []) {
          if (sample.time < Math.max(data.start, range.start)) continue;
          if (sample.time > Math.min(data.end, range.start + range.span)) break;
          const x = Math.min(
            width - 1,
            Math.round(fraction(range, sample.time) * width),
          );
          if (last !== x) ctx.fillRect(x, y + 6, 1.5, row - 12);
          last = x;
        }
      }
    }
    const observer = new ResizeObserver(draw);
    observer.observe(drawer);
    drawer.addEventListener("scroll", draw);
    draw();
    return () => {
      observer.disconnect();
      drawer.removeEventListener("scroll", draw);
    };
  }, [range, tape, data, width]);
  return (
    <>
      <div className="track-labels">
        {tape.tracks.map((track) => (
          <div key={track.id} title={track.name} style={{ height: row }}>
            {track.name}
          </div>
        ))}
      </div>
      <canvas ref={ref} />
    </>
  );
});
