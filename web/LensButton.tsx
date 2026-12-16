import type { PointerEvent } from "react";
import lensIcon from "./lens.png";
import "./LensButton.css";

function reflect(event: PointerEvent<HTMLButtonElement>) {
  const button = event.currentTarget;
  const bounds = button.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  // Limit the reflection to a circle inside the rim, even near button corners.
  const scale = 7 / Math.max(0.5, Math.hypot(x, y));
  button.style.setProperty("--glint-x", `${x * scale}px`);
  button.style.setProperty("--glint-y", `${y * scale}px`);
}

function reset(event: PointerEvent<HTMLButtonElement>) {
  event.currentTarget.style.removeProperty("--glint-x");
  event.currentTarget.style.removeProperty("--glint-y");
}

export function LensButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="lens-button"
      aria-label="Lens menu"
      title="Lens menu"
      onClick={onClick}
      onPointerMove={reflect}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      <span className="lens-glass">
        <img src={lensIcon} width={26} height={26} alt="" draggable={false} />
      </span>
    </button>
  );
}
