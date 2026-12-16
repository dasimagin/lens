import { Ellipsis, X } from "lucide-react";
import { useId } from "react";
import type { Topic } from "../tape/format";
import { dimension } from "../tape/markers";
import { toggleTopic, type Panel } from "./layout";
import "./PanelOptions.css";

type Props = {
  panel: Panel;
  topics: Topic[];
  change: (panel: Panel | null) => void;
};

export function PanelOptions({ panel, topics, change }: Props) {
  const id = useId();
  const title = panel.kind + " options";
  const available =
    panel.kind === "3D" ? topics.filter((t) => dimension(t.type) === 3) : [];

  return (
    <>
      <button
        title={title}
        aria-label={title}
        popoverTarget={id}
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const popup = document.getElementById(id)!;
          const below = innerHeight - bounds.bottom;
          const above = bounds.top > below && below < 260;
          popup.style.right =
            Math.max(6, Math.min(innerWidth - 226, innerWidth - bounds.right)) +
            "px";
          popup.style.top = above ? "auto" : bounds.bottom + 4 + "px";
          popup.style.bottom = above
            ? innerHeight - bounds.top + 4 + "px"
            : "auto";
          popup.style.maxHeight =
            Math.max(0, (above ? bounds.top : below) - 12) + "px";
        }}
      >
        <Ellipsis />
      </button>
      <div
        className="panel-options"
        id={id}
        popover="auto"
        aria-label={title}
        role="group"
        onDragStart={(e) => e.stopPropagation()}
      >
        {panel.kind === "3D" && (
          <>
            <div className="options-title">Topics</div>
            <div className="options-topics">
              {!available.length && <p>No 3D topics</p>}
              {available.map((t) => (
                <label key={t.id} title={t.name}>
                  <input
                    type="checkbox"
                    checked={panel.topics.includes(t.id)}
                    onChange={() => change(toggleTopic(panel, t.id))}
                  />
                  <span>{t.name}</span>
                </label>
              ))}
            </div>
            <hr />
            <label>
              <input
                type="checkbox"
                checked={panel.grid}
                onChange={(e) => change({ ...panel, grid: e.target.checked })}
              />
              XY grid
            </label>
            <label>
              <input
                type="checkbox"
                checked={panel.axes}
                onChange={(e) => change({ ...panel, axes: e.target.checked })}
              />
              XYZ axes
            </label>
            <hr />
          </>
        )}
        <button onClick={() => change(null)}>
          <X />
          Close panel
        </button>
      </div>
    </>
  );
}
