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

export type Bounds = { x: number; y: number; width: number; height: number };
export type Floating = { panel: Panel; bounds: Bounds };
export type Layout = {
  name: string;
  root: Tree | null;
  floating: Floating[];
  closed: Panel[];
};
export type Action = "duplicate" | "float" | "dock" | "close" | "delete";

export function layout(name: string, root: Tree | null = null): Layout {
  return { name, root, floating: [], closed: [] };
}

export function dock(value: Layout, p: Panel): Layout {
  return {
    ...value,
    root: value.root ? split(value.root, p) : p,
    closed: value.closed.filter((c) => c.id !== p.id),
  };
}

export function changePanel(value: Layout, p: Panel): Layout {
  const root = value.root && replace(value.root, p.id, () => p);
  const floating = value.floating.map((f) =>
    f.panel.id === p.id ? { ...f, panel: p } : f,
  );
  return { ...value, root, floating };
}

export function panelAction(value: Layout, p: Panel, action: Action): Layout {
  const { root, floating } = value;
  const current = floating.find((f) => f.panel.id === p.id);
  if (action === "duplicate") {
    const copy = {
      ...p,
      id: ++next,
      name: p.name + " copy",
      camera: Object.assign(new Camera(p.camera.dim), p.camera),
      topics: p.topics?.slice() ?? null,
    };
    if (!current)
      return {
        ...value,
        root: root && replace(root, p.id, () => split(p, copy)),
      };
    const { x, y, width, height } = current.bounds;
    const bounds = {
      width,
      height,
      x: Math.min(x + 0.03, 1 - width),
      y: Math.min(y + 0.04, 1 - height),
    };
    return { ...value, floating: [...floating, { panel: copy, bounds }] };
  }
  const rest = {
    ...value,
    root: root && replace(root, p.id, () => null),
    floating: floating.filter((f) => f.panel.id !== p.id),
  };
  switch (action) {
    case "float": {
      const offset = 0.035 * (floating.length % 6);
      const bounds = {
        x: 0.16 + offset,
        y: 0.12 + offset,
        width: 0.5,
        height: 0.55,
      };
      return { ...rest, floating: [...rest.floating, { panel: p, bounds }] };
    }
    case "dock":
      return dock(rest, p);
    case "close":
      return { ...rest, closed: [...value.closed, p] };
    case "delete":
      return rest;
  }
}
