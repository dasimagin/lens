import { useEffect, useRef, useState } from "react";
import { controls, Camera } from "./camera";
import { drawAxes } from "./axes";
import { renderer, viewport, type Layer } from "./gpu";

type Scene = { layers: Layer[]; grid: boolean; axes: boolean };
export function View({
  camera,
  saveCamera,
  ...scene
}: Scene & { camera: Camera; saveCamera?: () => void }) {
  const { dim } = camera;
  const ref = useRef<HTMLCanvasElement>(null);
  const indicator = useRef<HTMLCanvasElement>(null);
  const redraw = useRef<() => void>(() => {});
  const current = useRef(scene);
  const [error, setError] = useState("");
  useEffect(() => {
    let closed = false,
      dispose = () => {};
    renderer()
      .then((gpu) => {
        if (closed) return;
        const canvas = ref.current!;
        const view = viewport(gpu, canvas);

        function render() {
          try {
            const { layers, grid } = current.current;
            view.draw(camera, layers, grid);
          } catch (e) {
            setError(String(e));
          }
        }
        function update() {
          if (indicator.current) drawAxes(indicator.current, camera);
          render();
        }
        redraw.current = update;
        const stop = controls(canvas, camera, update, saveCamera);
        dispose = () => {
          stop();
          view.dispose();
        };
      })
      .catch((e) => setError(String(e)));
    return () => {
      closed = true;
      dispose();
    };
  }, [camera, saveCamera]);
  useEffect(() => {
    const old = current.current;
    current.current = scene;
    if (
      old.grid !== scene.grid ||
      old.axes !== scene.axes ||
      old.layers.length !== scene.layers.length ||
      old.layers.some((l, i) => scene.layers[i].sample !== l.sample)
    )
      redraw.current();
  }, [scene]);
  return (
    <>
      <canvas ref={ref} />
      {scene.axes && dim === 3 && (
        <canvas className="axes" ref={indicator} aria-label="XYZ orientation" />
      )}
      {(error || (!scene.layers.length && !scene.grid && !scene.axes)) && (
        <div className="hint">{error || "Select topics in panel options"}</div>
      )}
    </>
  );
}
