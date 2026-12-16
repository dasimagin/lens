import { PanelOptions } from "./PanelOptions";
import { FloatingPanel } from "./FloatingPanel";
import { TopicTree } from "./TopicTree";
import { toggleBranch } from "./topics";
import { useRef, type DragEvent } from "react";
import { type Recording, type WindowData, latest } from "../tape/recording";
import { dimension } from "../tape/markers";
import { View } from "../renderer/View";
import {
  move,
  replace,
  panelAction,
  changePanel,
  type Layout,
  type Panel,
  type Tree,
} from "./layout";

type Props = {
  layout: Layout;
  update: (layout: Layout) => void;
  tape?: Recording;
  data?: WindowData;
  time: number;
  saveCamera?: () => void;
};

export function Workspace({
  layout,
  update,
  tape,
  data,
  time,
  saveCamera,
}: Props) {
  const { root, floating } = layout;
  const dragged = useRef<Panel | null>(null);
  function drop(e: DragEvent, p: Panel) {
    e.preventDefault();
    if (dragged.current && root && !floating.some((f) => f.panel.id === p.id)) {
      const box = e.currentTarget.getBoundingClientRect();
      update({
        ...layout,
        root: move(
          root,
          dragged.current,
          p,
          (e.clientX - box.left) / box.width,
          (e.clientY - box.top) / box.height,
        ),
      });
      dragged.current = null;
      return;
    }
    if (!tape) return;
    const raw = e.dataTransfer.getData("application/x-lens-topics");
    if (!raw) return;
    let names: unknown;
    try {
      names = JSON.parse(raw);
    } catch {
      return;
    }
    if (!Array.isArray(names)) return;
    const requested = new Set(names);
    const compatible = tape.tracks
      .filter((t) => dimension(t.type) + "D" === p.kind)
      .map((t) => t.name);
    const matched = compatible.filter((name) => requested.has(name));
    if (matched.length)
      update(changePanel(layout, toggleBranch(p, matched, compatible)));
  }
  function render(p: Tree, isFloating = false): React.ReactNode {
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
              update({
                ...layout,
                root: replace(root!, p.id, () => ({
                  ...p,
                  ratio: Math.max(0.08, Math.min(0.92, ratio)),
                })),
              });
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
          draggable={!isFloating}
          onDragStart={(e) => {
            dragged.current = p;
            e.dataTransfer.setData("panel", String(p.id));
          }}
          onDragEnd={() => (dragged.current = null)}
        >
          <PanelOptions
            panel={p}
            topics={tape?.tracks ?? []}
            change={(next) => update(changePanel(layout, next))}
            floating={isFloating}
            act={(action) => update(panelAction(layout, p, action))}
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
                <TopicTree topics={tape.tracks} />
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
  return (
    <>
      {root && render(root)}
      {floating.map((f) => (
        <FloatingPanel
          key={f.panel.id}
          bounds={f.bounds}
          raise={() => {
            if (f !== floating.at(-1))
              update({
                ...layout,
                floating: [...floating.filter((item) => item !== f), f],
              });
          }}
          change={(bounds) =>
            update({
              ...layout,
              floating: floating.map((item) =>
                item === f ? { ...item, bounds } : item,
              ),
            })
          }
        >
          {render(f.panel, true)}
        </FloatingPanel>
      ))}
    </>
  );
}
