import {
  Ellipsis,
  Pencil,
  X,
  Settings,
  Copy,
  PanelsTopLeft,
  PanelTop,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { Topic } from "../tape/format";
import { dimension } from "../tape/markers";
import { type Action, type Panel } from "./layout";
import { toggleBranch } from "./topics";
import { TopicTree } from "./TopicTree";
import { Popup } from "./Popup";
import "./PanelOptions.css";

type Props = {
  panel: Panel;
  topics: Topic[];
  change: (panel: Panel) => void;
  floating: boolean;
  act: (action: Action) => void;
};

export function PanelOptions({ panel, topics, change, floating, act }: Props) {
  const [editing, setEditing] = useState(false);
  const available = useMemo(
    () => topics.filter((t) => dimension(t.type) + "D" === panel.kind),
    [topics, panel.kind],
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
      {panel.kind !== "Info" && (
        <Popup title={panel.name + " settings"} icon={<Settings />}>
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
          <div className="options-topics">
            <TopicTree
              topics={available}
              selection={panel.topics}
              toggle={(names) =>
                change(
                  toggleBranch(
                    panel,
                    names,
                    available.map((t) => t.name),
                  ),
                )
              }
            />
          </div>
        </Popup>
      )}
      <Popup title={panel.name + " actions"} icon={<Ellipsis />}>
        <button onClick={() => setEditing(true)}>
          <Pencil />
          Rename
        </button>
        <button onClick={() => act("duplicate")}>
          <Copy />
          Duplicate
        </button>
        {floating ? (
          <button onClick={() => act("dock")}>
            <PanelsTopLeft />
            Dock in grid
          </button>
        ) : (
          <button onClick={() => act("float")}>
            <PanelTop />
            Float
          </button>
        )}
        <hr />
        <button onClick={() => act("close")}>
          <X />
          Close
        </button>
        <button onClick={() => act("delete")}>
          <Trash2 />
          Delete
        </button>
      </Popup>
    </>
  );
}
