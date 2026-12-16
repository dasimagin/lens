import { Shortcuts } from "./player/ShortcutHelp";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { LensButton } from "./LensButton";
import { Plus, Box, Info, Square, FolderOpen } from "lucide-react";
import { demo, local, type Recording, type WindowData } from "./tape/recording";
import { dimension } from "./tape/markers";
import { Workspace } from "./workspace/Workspace";
import { panel, split, layout, dock, type Kind } from "./workspace/layout";
import { Player } from "./player/Player";
import "./style.css";

function App() {
  const [current, update] = useState(() => layout("Default"));
  const [step, setStep] = useState(1000);
  const [menu, show] = useState("");
  const [tape, setTape] = useState<Recording>();
  const [time, seek] = useState(0);
  const [data, setData] = useState<WindowData>();
  const [error, fail] = useState("");
  const files = useRef<HTMLInputElement>(null);
  async function open(selected?: File[]) {
    try {
      const next = await (selected ? local(selected) : demo());
      const initial = await next.load(0);
      setTape(next);
      setData(initial);
      seek(0);
      fail("");
      if (!selected) {
        const ids = (dim: number) =>
          next.tracks
            .filter((t) => dimension(t.type) === dim)
            .map((t) => t.name);
        update(
          layout(
            "Demo",
            split(
              panel("Info"),
              split(panel("3D", ids(3)), panel("2D", ids(2)), "row", 0.69),
              "row",
              0.18,
            ),
          ),
        );
      }
    } catch (e) {
      fail(String(e));
    }
  }
  useEffect(() => {
    if (new URLSearchParams(location.search).has("demo")) void open();
  }, []);
  const center = Math.round(time / 750);
  useEffect(() => {
    if (!tape) return;
    let active = true;
    tape
      .load(center * 750)
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e) => fail(String(e)));
    return () => {
      active = false;
    };
  }, [tape, center]);
  function add(kind: Kind) {
    const next = panel(kind);
    update(dock(current, next));
    show("");
  }
  return (
    <main
      onPointerDown={() => show("")}
      onKeyDown={(e) => {
        if (e.key === "Escape") show("");
      }}
    >
      <nav onPointerDown={(e) => e.stopPropagation()}>
        <input
          hidden
          type="file"
          multiple
          ref={files}
          onChange={(e) => {
            void open(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <LensButton onClick={() => show(menu === "file" ? "" : "file")} />
        <button
          title="Add panel"
          onClick={() => show(menu === "add" ? "" : "add")}
        >
          <Plus size={17} />
        </button>
        <button
          title="Keyboard shortcuts"
          aria-label="Keyboard shortcuts"
          aria-expanded={menu === "keys"}
          onClick={() => show(menu === "keys" ? "" : "keys")}
        >
          <kbd>A</kbd>
        </button>
        {menu === "keys" ? (
          <Shortcuts step={step} />
        ) : (
          menu && (
            <div className="menu" style={{ left: menu === "file" ? 5 : 43 }}>
              {menu === "file" ? (
                <button
                  onClick={() => {
                    show("");
                    files.current?.click();
                  }}
                >
                  <FolderOpen />
                  Open tape...
                </button>
              ) : (
                <>
                  <button onClick={() => add("Info")}>
                    <Info />
                    Info
                  </button>
                  <button onClick={() => add("3D")}>
                    <Box />
                    3D
                  </button>
                  <button onClick={() => add("2D")}>
                    <Square />
                    2D
                  </button>
                  {current.closed.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        update(dock(current, p));
                        show("");
                      }}
                    >
                      Reopen {p.name}
                    </button>
                  ))}
                </>
              )}
            </div>
          )
        )}
      </nav>
      <article>
        {
          <Workspace
            layout={current}
            update={update}
            tape={tape}
            time={time}
            data={
              data && time >= data.start && time <= data.end ? data : undefined
            }
          />
        }
        {error && (
          <button className="error" onClick={() => fail("")}>
            {error}
          </button>
        )}
      </article>
      <Player
        step={step}
        setStep={setStep}
        menuOpen={!!menu}
        key={tape?.name}
        tape={tape}
        data={data}
        time={time}
        seek={seek}
      />
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
