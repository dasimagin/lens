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
test("reject a bad index checksum", async () => {
  const index = new Uint8Array(await file("index").arrayBuffer());
  index[18] ^= 1;
  await expect(
    openRecording("demo", file("meta"), new Blob([index]), file("data")),
  ).rejects.toThrow(/checksum/);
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
