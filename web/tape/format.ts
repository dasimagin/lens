export type Topic = { id: number; name: string; type: string; count: number };
export type Chunk = {
  offset: number;
  length: number;
  count: number;
  start: number;
  end: number;
};
export type Clock = "publish" | "source";
export type Track = Topic & { chunks: Record<Clock, Chunk[]> };
type Clocks = Record<
  Clock,
  { duration: number; milliseconds: (ts: bigint) => number }
>;
export type Sample = { time: number; bytes: Uint8Array<ArrayBuffer> };

export function check(
  ok: unknown,
  message = "Invalid Tape recording",
): asserts ok {
  if (!ok) throw new Error(message);
}

function size(view: DataView, offset: number) {
  const value = Number(view.getBigUint64(offset, true));
  check(Number.isSafeInteger(value));
  return value;
}

function metadata(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const types = new Map<number, string>();
  const topics = new Map<number, Track>();
  for (let i = 16; i < view.byteLength;) {
    const kind = view.getUint8(i);
    const p = i + 5;
    i = p + view.getUint32(p - 4, true);
    check(i <= buffer.byteLength);
    if (kind !== 1 && kind !== 2) continue;
    const id = view.getUint32(p, true);
    const n = p + (kind === 1 ? 6 : 10);
    const length = view.getUint32(n, true);
    check(length > 0 && n + 4 + length <= i);
    const name = decoder.decode(new Uint8Array(buffer, n + 4, length));
    if (kind === 1) {
      types.set(id, view.getUint16(p + 4, true) === 1 ? name : "");
    } else {
      check(
        view.getUint16(p + 8, true) === 0,
        "This preview requires uncompressed Tape topics",
      );
      const type = types.get(view.getUint32(p + 4, true));
      check(type !== undefined && !topics.has(id));
      topics.set(id, {
        id,
        name,
        type,
        count: 0,
        chunks: { publish: [], source: [] },
      });
    }
  }
  return topics;
}

const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let j = 0; j < 8; j++) i = (i >>> 1) ^ (i & 1 ? 0x82f63b78 : 0);
  return i >>> 0;
});

function checksum(bytes: Uint8Array) {
  let crc = -1;
  for (const b of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ b) & 255];
  return ~crc >>> 0;
}

export function directory(
  meta: ArrayBuffer,
  index: ArrayBuffer,
  header: ArrayBuffer,
  dataSize: number,
) {
  const uuid = new Uint8Array(meta, 0, 16);
  check(
    uuid.every(
      (b, i) =>
        new Uint8Array(index)[i] === b && new Uint8Array(header)[i] === b,
    ),
    "Tape files do not match",
  );
  const topics = metadata(meta);
  const view = new DataView(index);
  const bounds = {
    publish: { first: 0xffffffffffffffffn, last: 0n },
    source: { first: 0xffffffffffffffffn, last: 0n },
  };
  function range(clock: Clock, position: number) {
    const start = view.getBigUint64(position, true),
      end = view.getBigUint64(position + 8, true);
    check(start <= end);
    if (start < bounds[clock].first) bounds[clock].first = start;
    if (end > bounds[clock].last) bounds[clock].last = end;
    return { start, end };
  }
  let previous = 16;
  const entries: (Pick<Chunk, "offset" | "length" | "count"> & {
    track: Track;
  } & Record<Clock, ReturnType<typeof range>>)[] = [];
  for (let i = 16; i + 64 <= index.byteLength; i += 64) {
    const bytes = new Uint8Array(index, i, 60);
    check(
      checksum(bytes) === view.getUint32(i + 60, true),
      "Invalid Tape index checksum",
    );
    if (bytes.every((b) => b === 0)) {
      check(i + 64 === index.byteLength);
      break;
    }
    const track = topics.get(view.getUint32(i, true));
    const offset = size(view, i + 4),
      length = size(view, i + 12),
      count = size(view, i + 52);
    const publish = range("publish", i + 20);
    const source = range("source", i + 36);
    check(
      track &&
        offset >= previous &&
        length >= 32 + 24 * count &&
        offset + length <= dataSize &&
        count > 0,
    );
    previous = offset + length;
    track.count += count;
    entries.push({ track, offset, length, count, publish, source });
  }
  const tracks = [...topics.values()];
  function timeline(clock: Clock) {
    const origin = entries.length ? bounds[clock].first : 0n;
    const milliseconds = (ts: bigint) => Number(ts - origin) / 1e6;
    for (const entry of entries) {
      const { track, offset, length, count } = entry;
      const { start, end } = entry[clock];
      track.chunks[clock].push({
        offset,
        length,
        count,
        start: milliseconds(start),
        end: milliseconds(end),
      });
    }
    for (const track of tracks)
      track.chunks[clock].sort((a, b) => a.start - b.start);
    return { milliseconds, duration: milliseconds(bounds[clock].last) };
  }
  return {
    tracks,
    clocks: { publish: timeline("publish"), source: timeline("source") },
  };
}

export function decode(
  buffer: ArrayBuffer,
  id: number,
  chunk: Chunk,
  clocks: Clocks,
) {
  const view = new DataView(buffer);
  const length = buffer.byteLength;
  check(
    view.getUint32(0, true) === id &&
      size(view, 8) === chunk.count &&
      size(view, 16) === length - 32 &&
      size(view, 24) === length - 32,
  );
  const samples: Record<Clock, Sample[]> = { publish: [], source: [] };
  let p = 32;
  for (let j = 0; j < chunk.count; j++) {
    const publish = clocks.publish.milliseconds(view.getBigUint64(p, true));
    const source = clocks.source.milliseconds(view.getBigUint64(p + 8, true));
    const n = size(view, p + 16);
    p += 24;
    const bytes = new Uint8Array(buffer, p, n);
    samples.publish.push({ time: publish, bytes });
    samples.source.push({ time: source, bytes });
    p += n;
  }
  check(p === length);
  return samples;
}
