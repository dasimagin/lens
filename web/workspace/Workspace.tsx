import { PanelOptions } from "./PanelOptions";
import { GripVertical } from "lucide-react";
import { useRef, type DragEvent } from "react";
import { type Recording, type WindowData, latest } from "../tape/recording";
import { dimension } from "../tape/markers";
import { View } from "../renderer/View";
import { move, replace, toggleTopic, type Panel, type Tree } from "./layout";

type Props = {
  root: Tree;
  update: (tree: Tree | null) => void;
  tape?: Recording;
  data?: WindowData;
  time: number;
  saveCamera?: () => void;
};

export function Workspace({
  root,
  update,
  tape,
  data,
  time,
  saveCamera,
}: Props) {
  const dragged = useRef<Panel | null>(null);
  function drop(e: DragEvent, p: Panel) {
    e.preventDefault();
    if (dragged.current) {
      const box = e.currentTarget.getBoundingClientRect();
      update(
        move(
          root,
          dragged.current,
          p,
          (e.clientX - box.left) / box.width,
          (e.clientY - box.top) / box.height,
        ),
      );
      dragged.current = null;
      return;
    }
    if (!tape) return;
    const topic = tape.tracks.find(
      (t) => String(t.id) === e.dataTransfer.getData("topic"),
    );
    if (!topic || dimension(topic.type) + "D" !== p.kind) return;
    update(
      replace(root, p.id, () =>
        toggleTopic(
          p,
          topic.name,
          tape.tracks
            .filter((t) => dimension(t.type) + "D" === p.kind)
            .map((t) => t.name),
        ),
      ),
    );
  }
  function render(p: Tree): React.ReactNode {
    if (!("kind" in p)) {
      const horizontal = p.axis === "row";
      return (
        <div key={p.id} className="split" style={{ flexDirection: p.axis }}>
          <div style={{ flex: p.ratio }}>{render(p.a)}</div>
          <div
            className={"divider " + p.axis}
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const r = e.currentTarget.parentElement!.getBoundingClientRect();
              const ratio = horizontal
                ? (e.clientX - r.left) / r.width
                : (e.clientY - r.top) / r.height;
              update(
                replace(root, p.id, () => ({
                  ...p,
                  ratio: Math.max(0.08, Math.min(0.92, ratio)),
                })),
              );
            }}
          />
          <div style={{ flex: 1 - p.ratio }}>{render(p.b)}</div>
        </div>
      );
    }
    const layers = (tape?.tracks ?? []).flatMap((t) => {
      if (
        (p.topics && !p.topics.includes(t.name)) ||
        dimension(t.type) + "D" !== p.kind
      )
        return [];
      const sample = latest(data?.rows.get(t.id) ?? [], time);
      return sample ? [{ sample, line: t.type.includes("LineStrip") }] : [];
    });
    return (
      <section
        key={p.id}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => drop(e, p)}
      >
        <header
          draggable
          onDragStart={(e) => {
            dragged.current = p;
            e.dataTransfer.setData("panel", String(p.id));
          }}
          onDragEnd={() => (dragged.current = null)}
        >
          <PanelOptions
            panel={p}
            topics={tape?.tracks ?? []}
            change={(next) => update(replace(root, p.id, () => next))}
          />
        </header>
        <div className="body">
          {p.kind === "Info" ? (
            tape ? (
              <div className="info">
                <strong>{tape.name}</strong>
                <dl>
                  <dt>Duration</dt>
                  <dd>{(tape.duration / 1000).toFixed(3)} s</dd>
                  <dt>Size</dt>
                  <dd>{(tape.size / 1e6).toFixed(2)} MB</dd>
                  <dt>Messages</dt>
                  <dd>
                    {tape.tracks
                      .reduce((n, t) => n + t.count, 0)
                      .toLocaleString("en-US")}
                  </dd>
                </dl>
                <h4>Topics</h4>
                {tape.tracks.map((t) => (
                  <div
                    className="topic"
                    key={t.id}
                    draggable
                    title={t.type + " - Drag to toggle in a view"}
                    onDragStart={(e) =>
                      e.dataTransfer.setData("topic", String(t.id))
                    }
                  >
                    <GripVertical />
                    {t.name}
                    <small>{t.count}</small>
                  </div>
                ))}
              </div>
            ) : (
              <div className="hint">Open a tape</div>
            )
          ) : (
            <View
              camera={p.camera}
              saveCamera={saveCamera}
              layers={layers}
              grid={p.grid}
              axes={p.axes}
            />
          )}
        </div>
      </section>
    );
  }
  return render(root);
}
