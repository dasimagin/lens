import { Camera } from "../renderer/camera";
export type Kind = "Info" | "3D" | "2D";
export type Panel = {
  id: number;
  kind: Kind;
  name: string;
  topics: string[] | null;
  camera: Camera;
  grid: boolean;
  axes: boolean;
};
export type Tree =
  | Panel
  | { id: number; axis: "row" | "column"; ratio: number; a: Tree; b: Tree };
let next = 0;
export function panel(kind: Kind, topics: string[] | null = []): Panel {
  return {
    id: ++next,
    kind,
    name: kind,
    topics,
    camera: new Camera(kind === "3D" ? 3 : 2),
    grid: false,
    axes: false,
  };
}
export function toggleTopic(
  panel: Panel,
  name: string,
  available: string[],
): Panel {
  const selected = panel.topics ?? available;
  const topics = selected.includes(name)
    ? selected.filter((t) => t !== name)
    : [...selected, name];
  return { ...panel, topics };
}
export function split(
  a: Tree,
  b: Tree,
  axis: "row" | "column" = "row",
  ratio = 0.5,
): Tree {
  return { id: ++next, a, b, axis, ratio };
}
export function replace(
  tree: Tree,
  id: number,
  fn: (node: Tree) => Tree | null,
): Tree | null {
  if (tree.id === id) return fn(tree);
  if ("kind" in tree) return tree;
  const a = replace(tree.a, id, fn),
    b = replace(tree.b, id, fn);
  if (!a || !b) return a ?? b;
  return { ...tree, a, b };
}
export function move(
  tree: Tree,
  source: Panel,
  target: Panel,
  x: number,
  y: number,
) {
  if (source.id === target.id) return tree;
  const horizontal = Math.abs(x - 0.5) > Math.abs(y - 0.5);
  const first = (horizontal ? x : y) < 0.5;
  const rest = replace(tree, source.id, () => null)!;
  return replace(rest, target.id, (node) =>
    split(
      first ? source : node,
      first ? node : source,
      horizontal ? "row" : "column",
    ),
  )!;
}
