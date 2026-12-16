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
  toggleTopic,
} from "../web/workspace/layout";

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
  const configured = toggleTopic(
    { ...first, grid: true, axes: true },
    "/b",
    [],
  );
  const tree = move(split(configured, second), configured, second, 0.95, 0.5);
  expect(tree.a).toMatchObject({ topics: ["/a"], grid: false, axes: false });
  expect(tree.b).toMatchObject({
    topics: ["/a", "/b"],
    grid: true,
    axes: true,
  });
  expect(toggleTopic(tree.b, "/a", []).topics).toEqual(["/b"]);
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
