import {
  layout,
  panel,
  split,
  type Layout,
  type Tree,
  type Panel,
} from "./layout";

function encodeNode(tree: Tree): object {
  if (!("kind" in tree)) {
    return {
      type: "split",
      direction: tree.axis === "row" ? "horizontal" : "vertical",
      ratio: tree.ratio,
      children: [encodeNode(tree.a), encodeNode(tree.b)],
    };
  }
  const { name, kind, topics, grid, axes } = tree;
  if (kind === "Info") return { type: "info", name };
  const { yaw, pitch, x, y, zoom } = tree.camera;
  return {
    type: kind.toLowerCase(),
    name,
    topics,
    camera: { yaw, pitch, x, y, zoom },
    ...(kind === "3D" ? { grid, axes } : {}),
  };
}

export function encodeLayout(value: Layout) {
  return {
    version: 1,
    name: value.name,
    root: value.root && encodeNode(value.root),
    floating: value.floating.map((f) => ({
      bounds: { ...f.bounds },
      panel: encodeNode(f.panel),
    })),
    closed: value.closed.map(encodeNode),
  };
}

function check(condition: unknown, field: string): asserts condition {
  if (!condition) throw new Error("Invalid layout " + field);
}
function object(value: unknown): Record<string, unknown> {
  check(value && typeof value === "object" && !Array.isArray(value), "object");
  return value as Record<string, unknown>;
}
function number(value: unknown, key: string, min = -Infinity, max = Infinity) {
  check(
    typeof value === "number" &&
      Number.isFinite(value) &&
      value >= min &&
      value <= max,
    key,
  );
  return value;
}
function name(value: unknown) {
  check(typeof value === "string" && value.trim(), "name");
  return value.trim();
}

function decodePanel(value: unknown): Panel {
  const v = object(value);
  check(v.type === "info" || v.type === "3d" || v.type === "2d", "panel type");
  const p = panel(v.type === "info" ? "Info" : v.type === "3d" ? "3D" : "2D");
  p.name = name(v.name);
  if (v.topics !== undefined) {
    check(
      v.topics === null ||
        (Array.isArray(v.topics) &&
          v.topics.every((t) => typeof t === "string" && t.length > 0)),
      "topics",
    );
    p.topics = v.topics === null ? null : [...new Set<string>(v.topics)];
  }
  for (const key of ["grid", "axes"] as const) {
    const flag = v[key];
    if (flag === undefined) continue;
    check(typeof flag === "boolean" && p.kind === "3D", key);
    p[key] = flag;
  }
  if (v.camera !== undefined) {
    const c = object(v.camera);
    p.camera.yaw = number(c.yaw, "yaw");
    p.camera.pitch = number(c.pitch, "pitch", 0.02, 1.57);
    p.camera.zoom = number(c.zoom, "zoom", 0.05, 200);
    p.camera.x = number(c.x, "x");
    p.camera.y = number(c.y, "y");
  }
  return p;
}

function decodeNode(value: unknown, depth = 0): Tree {
  const v = object(value);
  check(depth <= 256, "nesting");
  if (v.type !== "split") return decodePanel(v);
  check(
    v.direction === "horizontal" || v.direction === "vertical",
    "split direction",
  );
  check(Array.isArray(v.children) && v.children.length === 2, "split children");
  const ratio = number(v.ratio, "split ratio");
  check(ratio > 0 && ratio < 1, "split ratio");
  return split(
    decodeNode(v.children[0], depth + 1),
    decodeNode(v.children[1], depth + 1),
    v.direction === "horizontal" ? "row" : "column",
    ratio,
  );
}

export function decodeLayout(value: unknown): Layout {
  const v = object(value);
  check(v.version === 1, "version");
  const result = layout(
    name(v.name),
    v.root === null ? null : decodeNode(v.root),
  );
  if (v.closed !== undefined) {
    check(Array.isArray(v.closed), "closed panels");
    result.closed = v.closed.map(decodePanel);
  }
  if (v.floating !== undefined) {
    check(Array.isArray(v.floating), "floating panels");
    result.floating = v.floating.map((entry) => {
      const f = object(entry),
        b = object(f.bounds);
      const x = number(b.x, "left", 0, 1),
        y = number(b.y, "top", 0, 1);
      const width = number(b.width, "width", 0, 1),
        height = number(b.height, "height", 0, 1);
      check(
        width > 0 &&
          height > 0 &&
          x + width <= 1.000001 &&
          y + height <= 1.000001,
        "bounds",
      );
      return { panel: decodePanel(f.panel), bounds: { x, y, width, height } };
    });
  }
  return result;
}
