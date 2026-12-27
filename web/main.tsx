import { Shortcuts } from "./player/ShortcutHelp";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { LensButton } from "./LensButton";
import { Plus, Box, Info, Square, FolderOpen, CircleHelp } from "lucide-react";
import { demo, local, type Recording, type WindowData } from "./tape/recording";
import { LayoutMenu } from "./workspace/LayoutMenu";
import { useLayouts } from "./workspace/useLayouts";
import { setItem } from "./workspace/library";
import { Workspace } from "./workspace/Workspace";
import { panel, dock, type Layout, type Kind } from "./workspace/layout";
import { Player } from "./player/Player";
import "./style.css";

const demoMode = new URLSearchParams(location.search).has("demo");
function App() {
  const {
    library,
    setLibrary,
    schedule,
    error,
    setError: fail,
  } = useLayouts(demoMode);
  const current = library.items[library.active];
  function update(value: Layout) {
    setLibrary((prev) => setItem(prev, prev.active, value));
  }
  const [step, setStep] = useState(1000);
  const [menu, show] = useState("");
  const [tape, setTape] = useState<Recording>();
  const [time, seek] = useState(0);
  const [data, setData] = useState<WindowData>();

  const files = useRef<HTMLInputElement>(null);
  async function open(selected?: File[]) {
    try {
      const next = await (selected ? local(selected) : demo());
      const initial = await next.load(0);
      setTape(next);
      setData(initial);
      seek(0);
      fail("");
    } catch (e) {
      fail(String(e));
    }
  }
  useEffect(() => {
    if (demoMode) void open();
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
  // The views keep the last complete frame while the next part is loading.
  const ready = !!data && time >= data.start && time <= data.end;
  const frame = useRef({ time, data });
  if (ready) frame.current = { time, data };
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
        <button
          title="Add panel"
          onClick={() => show(menu === "add" ? "" : "add")}
        >
          <Plus size={17} />
        </button>
        <LensButton
          onClick={() => show(menu === "file" || menu === "keys" ? "" : "file")}
        />
        <LayoutMenu
          library={library}
          change={setLibrary}
          open={menu === "layouts"}
          show={(open) => show(open ? "layouts" : "")}
          fail={fail}
        />
        {menu === "keys" ? (
          <Shortcuts step={step} close={() => show("")} />
        ) : (
          (menu === "file" || menu === "add") && (
            <div
              className="menu"
              style={
                menu === "file"
                  ? { left: "50%", transform: "translateX(-50%)" }
                  : { left: 5 }
              }
            >
              {menu === "file" ? (
                <>
                  <button
                    onClick={() => {
                      show("");
                      files.current?.click();
                    }}
                  >
                    <FolderOpen />
                    Open...
                  </button>
                  <button onClick={() => show("keys")}>
                    <CircleHelp />
                    Help
                  </button>
                </>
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
        <Workspace
          saveCamera={schedule}
          layout={current}
          update={update}
          tape={tape}
          time={frame.current.time}
          data={frame.current.data}
        />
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
        changeClock={(next) => {
          setData(undefined);
          setTape(next);
        }}
        key={tape?.name}
        tape={tape}
        data={data}
        ready={ready}
        time={time}
        seek={seek}
      />
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
