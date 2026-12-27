import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { openRecording, latest } from "../web/tape/recording";
import { marker } from "../web/tape/markers";
import { Camera } from "../web/renderer/camera";
import {
  panel,
  split,
  move,
  replace,
  layout,
  panelAction,
  dock,
} from "../web/workspace/layout";

import { toggleBranch, topicTree } from "../web/workspace/topics";
const file = (name) =>
  new Blob([
    readFileSync((process.env.LENS_PUBLIC || "public") + "/demo.tape/" + name),
  ]);
test("read Tape writer output and retain static geometry across seeks", async () => {
  const tape = await openRecording(
    "demo",
    file("meta"),
    file("index"),
    file("data"),
  );
  expect(tape.duration).toBe(30000);
  const first = await tape.load(0);
  const last = await tape.load(30000);
  const samples = (data, name) =>
    data.rows.get(tape.tracks.find((t) => t.name === name).id);
  const cloud = samples(first, "/terrain")[0];
  expect(samples(last, "/terrain")[0]).toBe(cloud);
  const mesh = marker(cloud.bytes, 3);
  expect(mesh.count).toBe(1_000_000);
  expect(mesh.positions.buffer).toBe(cloud.bytes.buffer);
  expect(mesh.colors.buffer).toBe(cloud.bytes.buffer);
  expect(mesh.positions[0]).toBe(-20);
  expect(latest(samples(last, "/rover/2d"), 30000).time).toBe(30000);
  expect(latest(samples(first, "/rover/3d"), 40).time).toBeCloseTo(33.333);
  expect(samples(first, "/rover/3d").length).toBeLessThan(100);
  expect(() => marker(cloud.bytes.subarray(0, 100), 3)).toThrow();
});
test("reject a zero-length chunk", async () => {
  const index = new Uint8Array(await file("index").arrayBuffer());
  index.fill(0, 16 + 12, 16 + 20);
  await expect(
    openRecording("demo", file("meta"), new Blob([index]), file("data")),
  ).rejects.toThrow(/Invalid Tape recording/);
});
test("move and collapse splits without losing panel state", () => {
  const a = panel("3D", ["/a"]),
    b = panel("2D");
  const tree = move(split(a, b), a, b, 0.5, 0.9);
  expect(tree.axis).toBe("column");
  expect(tree.b).toBe(a);
  expect(replace(tree, b.id, () => null)).toBe(a);
});

test("3D options stay with their panel when rearranged", () => {
  const first = panel("3D", ["/a"]);
  const second = panel("3D", ["/a"]);
  const configured = toggleBranch(
    { ...first, grid: true, axes: true },
    ["/b"],
    [],
  );
  const tree = move(split(configured, second), configured, second, 0.95, 0.5);
  expect(tree.a).toMatchObject({ topics: ["/a"], grid: false, axes: false });
  expect(tree.b).toMatchObject({
    topics: ["/a", "/b"],
    grid: true,
    axes: true,
  });
  expect(toggleBranch(tree.b, ["/a"], []).topics).toEqual(["/b"]);
});

test("orientation follows the scene without camera pan or zoom", () => {
  const camera = new Camera(3);
  const initial = camera.rotation();
  camera.x = 40;
  camera.y = 7;
  camera.zoom = 3;
  expect(camera.rotation()).toEqual(initial);
  camera.yaw += 0.3;
  const rotation = camera.rotation();
  expect(rotation).not.toEqual(initial);
  const projection = camera.matrix(500, 500);
  for (const column of [0, 4, 8]) {
    for (const row of [0, 1]) {
      expect((projection[column + row] * 19) / camera.zoom).toBeCloseTo(
        rotation[column + row],
      );
    }
  }
});

test("toggle a whole path including a parent topic, without matching similar prefixes", () => {
  const names = ["/robot", "/robot/a", "/robot/b", "/robot2/a"];
  const tree = topicTree(names.map((name) => ({ name })));
  const branch = tree.children.get("/robot").topics.map((t) => t.name);
  expect(branch).toEqual(names.slice(0, 3));
  const full = toggleBranch(
    panel("3D", ["/robot/a", "/robot2/a"]),
    branch,
    names,
  );
  expect(new Set(full.topics)).toEqual(new Set(names));
  expect(toggleBranch(full, branch, names).topics).toEqual(["/robot2/a"]);
  expect(toggleBranch(panel("3D", null), branch, names).topics).toEqual([
    "/robot2/a",
  ]);
});

test("float, copy, dock, hide and reopen without sharing the camera", () => {
  const p = panel("3D", ["/path"]);
  const floating = panelAction(layout("Example", p), p, "float");
  expect(floating.root).toBeNull();
  const pair = panelAction(floating, p, "duplicate");
  const copy = pair.floating[1].panel;
  copy.camera.zoom = 5;
  expect(p.camera.zoom).toBe(1);
  const docked = panelAction(pair, copy, "dock");
  expect(docked.root).toBe(copy);
  const hidden = panelAction(docked, p, "close");
  expect(hidden.closed).toEqual([p]);
  expect(hidden.floating).toHaveLength(0);
  const restored = dock(hidden, p);
  expect(restored.closed).toHaveLength(0);
  expect(panelAction(restored, p, "delete").root).toBe(copy);
});

import { shortcut } from "../web/player/shortcuts";
test("keyboard seeks use the selected step and respect recording limits", () => {
  const press = (key, shift = false, speed = 1) =>
    shortcut(key, shift, 500, 900, 2500, speed);
  expect(press("ArrowLeft").time).toBe(400);
  expect(press("ArrowRight").time).toBe(1400);
  expect(press("ArrowRight", true).time).toBe(2500);
  expect(press("ArrowLeft", true).time).toBe(0);
  expect(press("ArrowUp", false, 4).speed).toBe(4);
  expect(press("ArrowDown", false, 0.25).speed).toBe(0.25);
  expect(press(" ").play).toBe(true);
});

import { encodeLayout, decodeLayout } from "../web/workspace/layoutJson";
import {
  initialLibrary,
  serialize,
  removeItem,
} from "../web/workspace/library";

test("JSON round trip includes names, camera and floating bounds, without runtime ids", () => {
  const a = panel("3D", ["/sensors/points"]);
  a.name = "Survey";
  a.camera.zoom = 2;
  a.grid = true;
  a.axes = true;
  const b = panel("Info");
  const c = panel("2D", null);
  const d = panel("3D", []);
  const original = layout(
    "Survey layout",
    split(split(a, b, "column", 0.3), split(c, d)),
  );
  const value = panelAction(panelAction(original, c, "float"), d, "close");
  const json = JSON.stringify(encodeLayout(value));
  expect(json).not.toContain('"id"');
  const copy = decodeLayout(JSON.parse(json));
  expect(encodeLayout(copy)).toEqual(encodeLayout(value));
  expect(copy.root.a.id).not.toBe(a.id);
  copy.root.a.camera.zoom = 3;
  expect(a.camera.zoom).toBe(2);
  expect(copy.root.a.camera.matrix(300, 400)).toHaveLength(16);
});

test("reject invalid layout before replacing a workspace", () => {
  const input = encodeLayout(layout("L", panel("3D")));
  for (const patch of [
    { version: 2 },
    { name: "" },
    { root: { type: "bad" } },
    { root: { ...input.root, topics: [7] } },
    { root: { ...input.root, camera: { ...input.root.camera, zoom: 0 } } },
    { root: { type: "split", ratio: 1, children: [], direction: "vertical" } },
    {
      floating: [
        { panel: input.root, bounds: { x: 0.9, width: 0.5, y: 0, height: 1 } },
      ],
    },
  ]) {
    expect(() => decodeLayout({ ...input, ...patch })).toThrow(
      /Invalid layout/,
    );
  }
});
test("restore last layout including explicit demo switches", () => {
  const library = initialLibrary(false, null);
  expect(library.items[library.active].root).toBeNull();
  const demo = initialLibrary(true, serialize(library));
  expect(demo.items[demo.active].name).toBe("Demo");
  demo.active = 2;
  const restored = initialLibrary(true, serialize(demo));
  expect(restored.items[restored.active].name).toBe("2D");
  const remaining = removeItem(restored, 1);
  expect(remaining.items[remaining.active].name).toBe("2D");
  expect(remaining.items.length).toBe(4);
});

test("source timeline uses source bounds and reuses the same marker bytes", async () => {
  const tape = await openRecording(
    "demo",
    file("meta"),
    file("index"),
    file("data"),
  );
  const source = tape.select("source");
  expect(tape.duration).toBe(30000);
  expect(source.duration).toBe(29900);
  const id = tape.tracks.find((t) => t.name === "/rover/3d").id;
  const published = (await tape.load(1500)).rows.get(id);
  const captured = (await source.load(1500)).rows.get(id);
  expect(latest(captured, 1000).bytes).toBe(latest(published, 1100).bytes);
  expect(latest(captured, 1000).bytes).not.toBe(latest(published, 1000).bytes);
  expect(latest((await source.load(29900)).rows.get(id), 29900).time).toBe(
    29900,
  );
});

import { at, fraction, pan, ticks, zoom } from "../web/player/ruler";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Player } from "../web/player/Player";

test("zoom keeps a message beneath the pointer; pan and seek stay in bounds", () => {
  const full = { start: 0, span: 30000 };
  const range = zoom(full, 30000, 0.7, 0.2);
  expect(range).toEqual({ start: 16800, span: 6000 });
  expect(at(range, 0.7)).toBe(at(full, 0.7));
  expect(fraction(range, 21000)).toBeCloseTo(0.7);
  expect(pan(range, 30000, -10).start).toBe(0);
  expect(pan(range, 30000, 10).start).toBe(24000);
  expect(at(range, -0.2)).toBe(range.start);
  expect(at(range, 1.1)).toBe(range.start + range.span);
  expect(zoom(range, 30000, 0.5, 10)).toEqual(full);
  expect(zoom(range, 30000, 0.5, 0).span).toBe(10);
});

test("ticks align with elapsed seconds and adapt to millisecond ranges", () => {
  const full = ticks({ start: 0, span: 30000 }, 900);
  expect(full.find((t) => t.label === "0:15").x).toBe(450);
  expect(full.some((t) => t.label === "")).toBe(true);
  const detail = ticks({ start: 59990, span: 20 }, 1000);
  expect(detail.find((t) => t.label === "1:00.000").x).toBe(500);
});

test("speed and time have separate menus, with no step selector in the toolbar", () => {
  const html = renderToStaticMarkup(
    createElement(Player, {
      tape: { clock: "publish", duration: 30000 },
      time: 1500,
      step: 500,
      menuOpen: false,
    }),
  );
  expect(html).not.toContain("<select");
  expect(html).not.toContain("00:30.000");
  expect(html.match(/popover="auto"/g)).toHaveLength(2);
  const triggers = [...html.matchAll(/popovertarget="([^"]+)"/gi)].map(
    (m) => m[1],
  );
  expect(new Set(triggers).size).toBe(2);
  for (const id of triggers) expect(html).toContain('id="' + id + '"');
  expect(html.indexOf("Playback speed")).toBeLessThan(
    html.indexOf("00:01.500"),
  );
  expect(html.indexOf("Jump step")).toBeGreaterThan(
    html.indexOf("Source time"),
  );
});
