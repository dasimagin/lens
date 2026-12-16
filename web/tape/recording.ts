import { check, decode, directory, type Chunk, type Sample } from "./format";

export type WindowData = {
  start: number;
  end: number;
  rows: Map<number, Sample[]>;
};
export type Recording = Awaited<ReturnType<typeof openRecording>>;

export function latest(samples: Sample[], time: number) {
  let lo = 0,
    hi = samples.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (samples[mid].time <= time) lo = mid + 1;
    else hi = mid;
  }
  return samples[lo - 1] as Sample | undefined;
}

function neighborhood(chunks: Chunk[], start: number, end: number) {
  const selected = [];
  let prior: Chunk | undefined;
  for (const chunk of chunks) {
    if (chunk.start > end) break;
    if (chunk.end >= start) selected.push(chunk);
    else if (!prior || chunk.end >= prior.end) prior = chunk;
  }
  if (prior) selected.unshift(prior);
  return selected;
}

export async function openRecording(
  name: string,
  meta: Blob,
  index: Blob,
  data: Blob,
) {
  const [m, i, h] = await Promise.all([
    meta.arrayBuffer(),
    index.arrayBuffer(),
    data.slice(0, 16).arrayBuffer(),
  ]);
  const { tracks, duration, milliseconds } = directory(m, i, h, data.size);
  const cache = new Map<Chunk, Promise<Sample[]>>();
  async function load(time: number): Promise<WindowData> {
    const start = Math.max(0, time - 1500),
      end = Math.min(duration, time + 1500);
    const active = new Set<Chunk>();
    const rows = new Map<number, Sample[]>();
    const pending = tracks.map(async (track) => {
      const groups = await Promise.all(
        neighborhood(track.chunks, start, end).map((chunk) => {
          active.add(chunk);
          let result = cache.get(chunk);
          if (!result) {
            result = data
              .slice(chunk.offset, chunk.offset + chunk.length)
              .arrayBuffer()
              .then((buffer) => decode(buffer, track.id, chunk, milliseconds));
            cache.set(chunk, result);
          }
          return result;
        }),
      );
      rows.set(
        track.id,
        groups.flat().sort((a, b) => a.time - b.time),
      );
    });
    for (const chunk of cache.keys())
      if (!active.has(chunk)) cache.delete(chunk);
    await Promise.all(pending);
    return { start, end, rows };
  }
  return {
    name,
    tracks,
    duration,
    load,
    size: meta.size + index.size + data.size,
  };
}

export async function demo() {
  const [meta, index, data] = await Promise.all(
    ["meta", "index", "data"].map(async (file) => {
      const response = await fetch("./demo.tape/" + file);
      check(response.ok, "Demo recording unavailable");
      return response.blob();
    }),
  );
  return openRecording("demo.tape", meta, index, data);
}

export function local(files: File[]) {
  const [meta, index, data] = ["meta", "index", "data"].map((name) =>
    files.find((file) => file.name === name),
  );
  check(
    meta && index && data,
    "Select the meta, index and data files together",
  );
  return openRecording(
    meta.webkitRelativePath.split("/")[0] || "Local tape",
    meta,
    index,
    data,
  );
}
