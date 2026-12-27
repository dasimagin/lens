import { check, type Clock, type Sample, type Topic } from "./format";
import { Reader, Timeline, type Message } from "./sdk/tape.mjs";

export type WindowData = {
  start: number;
  end: number;
  rows: Map<number, Sample[]>;
};
export type Recording = {
  name: string;
  tracks: Topic[];
  size: number;
  clock: Clock;
  duration: number;
  select: (clock: Clock) => Recording;
  load: (time: number) => Promise<WindowData>;
};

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

// Messages of one second.
type Part = {
  messages: Message[];
  before: Map<number, Message>; // last message of each topic before the part
  after: Map<number, Message>; // last message of each topic by its end
};

export async function openRecording(
  name: string,
  meta: Blob,
  index: Blob,
  data: Blob,
) {
  const reader = await Reader.open({ meta, index, data });
  const types = new Map(reader.types.map((t) => [t.id, t]));
  const tracks = reader.topics.map((topic) => {
    const type = types.get(topic.typeId);
    return {
      id: topic.id,
      name: topic.name,
      type: type?.encoding === "fbs" ? type.name : "",
      count: reader.stats.topic(topic.id)?.messageCount ?? 0,
    };
  });

  // Every query returns new objects. Reuse the last one of each topic, so that
  // the renderer does not upload static geometry again after a jump.
  const held = new Map<number, Message>();
  function reuse(message: Message) {
    const last = held.get(message.topicId);
    return last?.publishTs === message.publishTs &&
      last.sourceTs === message.sourceTs
      ? last
      : message;
  }

  function select(clock: Clock): Recording {
    const range = reader.stats.total[clock];
    const milliseconds = (ts: bigint) => Number(ts - range.min) / 1e6;
    const stamp = (m: Message) =>
      clock === "publish" ? m.publishTs : m.sourceTs;
    const duration = milliseconds(range.max);
    const parts = new Map<number, Promise<Part>>();

    async function read(second: number): Promise<Part> {
      const min = range.min + BigInt(second) * 1_000_000_000n;
      const prior = parts.get(second - 1);
      const [known, found] = await Promise.all([
        prior,
        reader.query({
          timeline: clock === "publish" ? Timeline.PUBLISH : Timeline.SOURCE,
          time: { min, max: min + 999_999_999n },
          includePrevious: !prior,
        }),
      ]);
      const before = new Map(known?.after);
      const messages: Message[] = [];
      for (const m of found) {
        if (stamp(m) < min) before.set(m.topicId, reuse(m));
        else messages.push(m);
      }
      const ends = new Map(messages.map((m, i) => [m.topicId, i]));
      const after = new Map(before);
      for (const [topic, i] of ends) {
        messages[i] = reuse(messages[i]);
        after.set(topic, messages[i]);
      }
      for (const m of after.values()) held.set(m.topicId, m);
      return { messages, before, after };
    }

    async function load(time: number): Promise<WindowData> {
      const start = Math.max(0, time - 1500),
        end = Math.min(duration, time + 1500);
      const first = Math.floor(start / 1000),
        last = Math.floor(end / 1000);
      const pending: Promise<Part>[] = [];
      for (let second = first; second <= last; second++) {
        const part = parts.get(second) ?? read(second);
        parts.set(second, part);
        pending.push(part);
      }
      for (const second of parts.keys())
        if (second < first || second > last) parts.delete(second);

      const loaded = await Promise.all(pending);
      const rows = new Map<number, Sample[]>(tracks.map((t) => [t.id, []]));
      for (const m of [
        ...(loaded[0]?.before.values() ?? []),
        ...loaded.flatMap((part) => part.messages),
      ])
        rows
          .get(m.topicId)
          ?.push({ time: milliseconds(stamp(m)), bytes: m.payload });
      return { start, end, rows };
    }

    return {
      name,
      tracks,
      clock,
      select,
      duration,
      load,
      size: meta.size + index.size + data.size,
    };
  }
  return select("publish");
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
