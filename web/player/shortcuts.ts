export const steps = [100, 500, 1000, 5000, 10000];
export function stepLabel(ms: number) {
  return ms < 1000 ? ms + " ms" : ms / 1000 + " s";
}

export function shortcut(
  key: string,
  shift: boolean,
  step: number,
  time: number,
  end: number,
  speed: number,
) {
  switch (key) {
    case " ":
      return { play: true };
    case "ArrowUp":
      return { speed: Math.min(4, speed * 2) };
    case "ArrowDown":
      return { speed: Math.max(0.25, speed / 2) };
    case "ArrowLeft":
    case "ArrowRight": {
      const delta = step * (shift ? 5 : 1) * (key === "ArrowLeft" ? -1 : 1);
      return { time: Math.max(0, Math.min(end, time + delta)) };
    }
  }
}
