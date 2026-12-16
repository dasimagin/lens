import { Ellipsis, Pencil, X } from "lucide-react";
import { useId, useState } from "react";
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
  const [editing, setEditing] = useState(false);
  const title = panel.name + " options";
  const available = topics.filter(
    (t) => dimension(t.type) + "D" === panel.kind,
  );

  return (
    <>
      {editing ? (
        <input
          className="panel-name"
          aria-label="Panel name"
          autoFocus
          defaultValue={panel.name}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={(e) => {
            const name = e.currentTarget.value.trim();
            if (name && name !== panel.name) change({ ...panel, name });
            setEditing(false);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              e.currentTarget.value = panel.name;
              e.currentTarget.blur();
            }
          }}
        />
      ) : (
        <span
          className="panel-name"
          title={panel.name}
          onDoubleClick={() => setEditing(true)}
        >
          {panel.name}
        </span>
      )}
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
        {panel.kind !== "Info" && (
          <>
            <div className="options-title">Topics</div>
            <div className="options-topics">
              {!available.length && <p>No {panel.kind} topics</p>}
              {available.map((t) => (
                <label key={t.id} title={t.name}>
                  <input
                    type="checkbox"
                    checked={
                      panel.topics === null || panel.topics.includes(t.name)
                    }
                    onChange={() =>
                      change(
                        toggleTopic(
                          panel,
                          t.name,
                          available.map((t) => t.name),
                        ),
                      )
                    }
                  />
                  <span>{t.name}</span>
                </label>
              ))}
            </div>
            <hr />
          </>
        )}
        {panel.kind === "3D" && (
          <>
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
        <button
          onClick={(e) => {
            e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover();
            setEditing(true);
          }}
        >
          <Pencil />
          Rename
        </button>
        <button onClick={() => change(null)}>
          <X />
          Close panel
        </button>
      </div>
    </>
  );
}
