import { Timeline } from "./Timeline";
import { useState, useEffect } from "react";
import {
  ChevronUp,
  ChevronDown,
  SkipBack,
  SkipForward,
  Play,
  Pause,
} from "lucide-react";
import type { Recording, WindowData } from "../tape/recording";
function clock(t: number) {
  return (
    String(Math.floor(t / 60000)).padStart(2, "0") +
    ":" +
    ((t % 60000) / 1000).toFixed(3).padStart(6, "0")
  );
}
export function Player({
  tape,
  time,
  seek,
  data,
}: {
  tape?: Recording;
  time: number;
  seek: (t: number) => void;
  data?: WindowData;
}) {
  const [open, toggle] = useState(false);
  const [running, play] = useState(false);
  const [speed, setSpeed] = useState(1);
  const end = tape?.duration ?? 0;
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const start = performance.now();
    function tick(now: number) {
      const next = time + (now - start) * speed;
      seek(Math.min(end, next));
      if (next >= end) play(false);
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, speed, end]);
  function jump(t: number) {
    play(false);
    seek(t);
  }
  return (
    <>
      <footer>
        <button disabled={!end} title="Start" onClick={() => jump(0)}>
          <SkipBack />
        </button>
        <button
          disabled={!end}
          title={running ? "Pause" : "Play"}
          onClick={() => {
            if (time === end) seek(0);
            play(!running);
          }}
        >
          {running ? <Pause /> : <Play />}
        </button>
        <button disabled={!end} title="End" onClick={() => jump(end)}>
          <SkipForward />
        </button>
        <button
          title="Speed"
          onClick={() => setSpeed(speed === 4 ? 0.25 : speed * 2)}
        >
          {speed}x
        </button>
        <time>{clock(time)}</time>
        <div className="scrub">
          {data && end > 0 && (
            <div
              className="cached"
              style={{
                left: (data.start / end) * 100 + "%",
                width: ((data.end - data.start) / end) * 100 + "%",
              }}
            />
          )}
          <input
            type="range"
            aria-label="Playback position"
            disabled={!end}
            value={time}
            min={0}
            max={end || 1}
            step="any"
            onChange={(e) => jump(+e.target.value)}
          />
        </div>
        <time>{clock(end)}</time>
        <button title="Topic timeline" onClick={() => toggle(!open)}>
          {open ? <ChevronDown /> : <ChevronUp />}
        </button>
      </footer>
      {open && data && tape && time >= data.start && time <= data.end && (
        <Timeline tape={tape} data={data} time={time} jump={jump} />
      )}
    </>
  );
}
