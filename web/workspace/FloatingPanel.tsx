import { useRef, type ReactNode, type PointerEvent } from "react";
import type { Bounds } from "./layout";

type Props = {
  bounds: Bounds;
  change: (bounds: Bounds) => void;
  raise: () => void;
  children: ReactNode;
};

export function FloatingPanel({ bounds, change, raise, children }: Props) {
  const start = useRef<{
    x: number;
    y: number;
    size: boolean;
    bounds: Bounds;
  } | null>(null);
  function begin(e: PointerEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    const size = target.classList.contains("resize-corner");
    if (
      !size &&
      (!target.closest("header") || target.closest("button,input,[popover]"))
    )
      return;
    if (e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, size, bounds };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent<HTMLDivElement>) {
    if (!start.current || !e.currentTarget.hasPointerCapture(e.pointerId))
      return;
    const rect = e.currentTarget.parentElement!.getBoundingClientRect();
    const { x, y, width, height } = start.current.bounds;
    const dx = (e.clientX - start.current.x) / rect.width,
      dy = (e.clientY - start.current.y) / rect.height;
    if (start.current.size) {
      change({
        x,
        y,
        width: Math.min(1 - x, Math.max(180 / rect.width, width + dx)),
        height: Math.min(1 - y, Math.max(110 / rect.height, height + dy)),
      });
    } else {
      change({
        x: Math.max(0, Math.min(1 - width, x + dx)),
        y: Math.max(0, Math.min(1 - height, y + dy)),
        width,
        height,
      });
    }
  }
  return (
    <div
      className="floating"
      style={{
        left: bounds.x * 100 + "%",
        top: bounds.y * 100 + "%",
        width: bounds.width * 100 + "%",
        height: bounds.height * 100 + "%",
      }}
      onPointerDownCapture={raise}
      onPointerDown={begin}
      onPointerMove={drag}
      onLostPointerCapture={() => (start.current = null)}
    >
      {children}
      <div className="resize-corner" />
    </div>
  );
}
