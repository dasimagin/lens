import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type CSSProperties,
} from "react";
import type { Recording, WindowData } from "../tape/recording";
import { at, clamp, fraction, pan, zoom, type Range } from "./ruler";
import { RulerCanvas, TopicRows } from "./TimelineCanvas";
import "./Timeline.css";

type Props = {
  tape?: Recording;
  data?: WindowData;
  time: number;
  jump: (t: number) => void;
  open: boolean;
};

export function Timeline({ tape, data, time, jump, open }: Props) {
  const end = tape?.duration ?? 0;
  const [range, setRange] = useState<Range>({ start: 0, span: end });
  const [height, resize] = useState(166);
  const ruler = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; range: Range; pan: boolean } | null>(null);
  const [width, setWidth] = useState(0);
  const position = fraction(range, time);
  const expanded = open && !!tape;

  useLayoutEffect(() => {
    const node = ruler.current!;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = ruler.current!;
    function wheel(e: WheelEvent) {
      if (!end) return;
      e.preventDefault();
      const box = node.getBoundingClientRect();
      const anchor = clamp((e.clientX - box.left) / box.width, 1);
      const scale = e.deltaMode === 1 ? 16 : 1;
      setRange((old) =>
        Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey
          ? pan(old, end, ((e.deltaX || e.deltaY) * scale) / box.width)
          : zoom(
              old,
              end,
              anchor,
              Math.exp(Math.max(-2, Math.min(2, e.deltaY * scale * 0.003))),
            ),
      );
    }
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [end]);

  useLayoutEffect(() => {
    if (drag.current) return;
    setRange((old) =>
      time < old.start || time > old.start + old.span
        ? { ...old, start: clamp(time - old.span / 2, end - old.span) }
        : old,
    );
  }, [time, end]);

  function move(e: PointerEvent<HTMLElement>) {
    const start = drag.current;
    if (!start) return;
    const box = ruler.current!.getBoundingClientRect();
    if (start.pan)
      setRange(pan(start.range, end, (start.x - e.clientX) / box.width));
    else jump(at(start.range, (e.clientX - box.left) / box.width));
  }
  function begin(e: PointerEvent<HTMLElement>) {
    if (!end || e.button !== 0) return;
    const box = ruler.current!.getBoundingClientRect();
    if (e.clientX < box.left - 6 || e.clientX > box.right + 6) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { range, x: e.clientX, pan: e.shiftKey };
    move(e);
  }
  const gestures = {
    onPointerDown: begin,
    onPointerMove: move,
    onLostPointerCapture: () => {
      drag.current = null;
    },
    onDoubleClick: () => setRange({ start: 0, span: end }),
  };
  const cachedStart = data ? clamp(fraction(range, data.start), 1) : 0;
  const cachedEnd = data ? clamp(fraction(range, data.end), 1) : 0;
  return (
    <>
      <div
        className="ruler"
        ref={ruler}
        {...gestures}
        role="slider"
        tabIndex={0}
        aria-label="Playback position"
        aria-valuemin={0}
        aria-valuemax={end}
        aria-valuenow={time}
        onKeyDown={(e) => {
          if (e.key === "Home") jump(0);
          if (e.key === "End") jump(end);
        }}
        title="Click or drag to seek. Scroll to zoom. Shift-drag to pan. Double-click to reset."
      >
        <RulerCanvas range={range} width={width} />
        <div className="rail">
          <div
            className="played"
            style={{ width: clamp(position, 1) * 100 + "%" }}
          />
          <div
            className="cached"
            style={{
              left: cachedStart * 100 + "%",
              width: (cachedEnd - cachedStart) * 100 + "%",
            }}
          />
        </div>
      </div>
      {expanded && (
        <>
          <div
            className="drawer"
            style={
              {
                height,
                "--rows-height": "min(" + height + "px,65vh)",
              } as CSSProperties
            }
            {...gestures}
          >
            <TopicRows tape={tape} data={data} range={range} width={width} />
          </div>
          <div
            className="handle"
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                resize(
                  Math.min(
                    innerHeight * 0.65,
                    Math.max(54, innerHeight - e.clientY - 40),
                  ),
                );
            }}
          />
        </>
      )}
      {end > 0 && position >= 0 && position <= 1 && (
        <div
          className="playhead-layer"
          style={{ gridRow: expanded ? "1 / 3" : "1" }}
        >
          <div className="playhead" style={{ left: position * 100 + "%" }} />
        </div>
      )}
    </>
  );
}
