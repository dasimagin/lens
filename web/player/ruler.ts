export type Range = { start: number; span: number };
export function clamp(value: number, max: number) {
  return Math.max(0, Math.min(max, value));
}
export function at(range: Range, fraction: number) {
  return range.start + range.span * clamp(fraction, 1);
}
export function fraction(range: Range, time: number) {
  return (time - range.start) / (range.span || 1);
}

export function zoom(
  range: Range,
  end: number,
  anchor: number,
  factor: number,
): Range {
  const span = Math.min(end, Math.max(10, range.span * factor));
  return { start: clamp(at(range, anchor) - span * anchor, end - span), span };
}
export function pan(range: Range, end: number, delta: number): Range {
  return {
    ...range,
    start: clamp(range.start + delta * range.span, end - range.span),
  };
}

const intervals = [
  1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 15000, 30000,
  60000, 120000, 300000, 600000, 900000, 1800000, 3600000,
];

export function ticks(range: Range, width: number) {
  const target = (range.span * 86) / Math.max(1, width);
  const step =
    intervals.find((i) => i >= target) ?? Math.ceil(target / 3600000) * 3600000;
  const tenth = step / 10;
  const marks = [];
  const first = Math.ceil(range.start / tenth);
  const last = Math.floor((range.start + range.span) / tenth);
  for (let i = first; i <= last; i++) {
    const time = i * tenth;
    marks.push({
      x: fraction(range, time) * width,
      label: i % 10 === 0 ? label(Math.round(time), step) : "",
      fine: i % 2 !== 0,
    });
  }
  return marks;
}
function label(ms: number, step: number) {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor(ms / 1000) % 60;
  const base = minutes + ":" + String(seconds).padStart(2, "0");
  if (step >= 1000) return base;
  return (
    base +
    "." +
    String(ms % 1000)
      .padStart(3, "0")
      .slice(0, step >= 100 ? 1 : step >= 10 ? 2 : 3)
  );
}
