import { useEffect, useRef, useState } from "react";
import type { Recording, WindowData } from "../tape/recording";

const gutter = 144;
const row = 22;

export function Timeline({
  tape,
  data,
  time,
  jump,
}: {
  tape: Recording;
  data: WindowData;
  time: number;
  jump: (t: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [height, resize] = useState(170);
  const span = (data.end - data.start) / zoom;
  const start = Math.min(
    data.end - span,
    Math.max(data.start, time - span / 2),
  );
  const end = start + span;
  const fullHeight = (tape.tracks.length + 1) * row;
  useEffect(() => {
    const canvas = ref.current!;
    function draw() {
      const ratio = window.devicePixelRatio;
      const width = canvas.clientWidth;
      canvas.width = width * ratio;
      canvas.height = fullHeight * ratio;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(ratio, ratio);
      ctx.font = "11px ui-monospace, monospace";
      const available = width - gutter - 10;
      const x = (ms: number) =>
        gutter + Math.round(((ms - start) * available) / (span || 1));
      ctx.fillStyle = "#818894";
      ctx.fillText(
        tape.clock === "source" ? "Source time" : "Publish time",
        12,
        15,
      );
      const steps = Math.max(1, Math.floor(available / 90));
      for (let i = 0; i < steps; i++) {
        const t = start + (span * i) / steps;
        ctx.fillStyle = "#292d34";
        ctx.fillRect(x(t), row, 1, fullHeight);
        ctx.fillStyle = "#939aa7";
        ctx.fillText((t / 1000).toFixed(3) + " s", x(t), 15);
      }
      tape.tracks.forEach((track, i) => {
        const y = (i + 1) * row;
        ctx.fillStyle = "#272a30";
        ctx.fillRect(0, y, width, 1);
        ctx.fillStyle = "#c5c9d1";
        ctx.fillText(track.name, 12, y + 15, gutter - 20);
        ctx.fillStyle = "#85b6d5";
        let last = -1;
        for (const sample of data.rows.get(track.id) ?? []) {
          if (sample.time < start) continue;
          if (sample.time > end) break;
          const pixel = x(sample.time);
          if (pixel !== last) ctx.fillRect(pixel, y + 5, 1.5, 12);
          last = pixel;
        }
      });
    }
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [tape, data, start, end, span, fullHeight]);
  return (
    <div className="drawer" style={{ height }}>
      <div
        className="handle"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            resize(
              Math.min(
                innerHeight * 0.65,
                Math.max(60, innerHeight - e.clientY),
              ),
            );
        }}
      />
      <div className="tracks">
        <canvas
          ref={ref}
          style={{ height: fullHeight }}
          onWheel={(e) => {
            if (e.ctrlKey || (Math.abs(e.deltaY) > 0 && fullHeight <= height))
              setZoom((z) =>
                Math.min(64, Math.max(1, z * Math.exp(-e.deltaY * 0.005))),
              );
          }}
          onClick={(e) => {
            const x = e.nativeEvent.offsetX - gutter;
            if (x >= 0)
              jump(
                start +
                  span *
                    Math.min(
                      1,
                      x /
                        Math.max(1, e.currentTarget.clientWidth - gutter - 10),
                    ),
              );
          }}
        />
        <div
          className="cursor"
          style={{
            height: fullHeight,
            left:
              "calc(" +
              gutter +
              "px + (100% - " +
              (gutter + 10) +
              "px) * " +
              (time - start) / (span || 1) +
              ")",
          }}
        />
      </div>
    </div>
  );
}
