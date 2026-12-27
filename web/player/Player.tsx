import { PlayerMenus } from "./PlayerMenus";
import { shortcut } from "./shortcuts";
import "./Player.css";
import { Timeline } from "./Timeline";
import { useState, useEffect, useEffectEvent, useRef } from "react";
import {
  ChevronUp,
  ChevronDown,
  Rewind,
  FastForward,
  Play,
  Pause,
} from "lucide-react";
import type { Recording, WindowData } from "../tape/recording";
function clock(t: number) {
  const ms = Math.round(t);
  return (
    String(Math.floor(ms / 60000)).padStart(2, "0") +
    ":" +
    String(Math.floor(ms / 1000) % 60).padStart(2, "0") +
    "." +
    String(ms % 1000).padStart(3, "0")
  );
}
export function Player({
  tape,
  time,
  seek,
  data,
  ready,
  step,
  setStep,
  menuOpen,
  changeClock,
}: {
  step: number;
  setStep: (n: number) => void;
  menuOpen: boolean;
  changeClock: (value: Recording) => void;
  tape?: Recording;
  time: number;
  seek: (t: number) => void;
  data?: WindowData;
  ready: boolean;
}) {
  const [open, toggle] = useState(false);
  const [running, play] = useState(false);
  const [speed, setSpeed] = useState(1);
  const end = tape?.duration ?? 0;
  const anchor = useRef({ time: 0, now: 0 });
  function jump(value: number) {
    anchor.current = { time: value, now: performance.now() };
    seek(value);
  }
  function togglePlayback() {
    if (!running) jump(time === end ? 0 : time);
    play(!running);
  }
  function rate(value: number) {
    if (running) jump(time);
    setSpeed(value);
  }
  const start = useEffectEvent(() => {
    anchor.current = { time, now: performance.now() };
  });
  useEffect(() => {
    if (!running || !ready) return;
    start();
    let frame = 0;
    function tick(now: number) {
      const next =
        anchor.current.time + Math.max(0, now - anchor.current.now) * speed;
      seek(Math.min(end, next));
      if (next >= end) play(false);
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, ready, speed, end, seek]);
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (
      !end ||
      menuOpen ||
      e.defaultPrevented ||
      e.isComposing ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    const target = e.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        target.closest(
          "textarea,select,input:not([type=range]),button:focus-visible",
        ))
    )
      return;
    if (document.querySelector(":popover-open")) return;
    const action = shortcut(e.key, e.shiftKey, step, time, end, speed);
    if (!action) return;
    e.preventDefault();
    if (action.play) {
      if (!e.repeat) togglePlayback();
    } else if (action.speed !== undefined) rate(action.speed);
    else if (action.time !== undefined) jump(action.time);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
  return (
    <footer className="player">
      <div className="controls">
        <div className="transport">
          <button disabled={!end} title="Start" onClick={() => jump(0)}>
            <Rewind />
          </button>
          <button
            disabled={!end}
            title={running ? "Pause" : "Play"}
            onClick={togglePlayback}
          >
            {running ? <Pause /> : <Play />}
          </button>
          <button disabled={!end} title="End" onClick={() => jump(end)}>
            <FastForward />
          </button>
        </div>
        <PlayerMenus
          speed={speed}
          rate={rate}
          elapsed={clock(time)}
          step={step}
          setStep={setStep}
          clock={tape?.clock ?? "publish"}
          select={(clock) => {
            if (!tape || tape.clock === clock) return;
            const next = tape.select(clock);
            jump(Math.min(time, next.duration));
            changeClock(next);
          }}
        />
      </div>
      <Timeline
        key={tape?.clock}
        tape={tape}
        data={data}
        time={time}
        jump={jump}
        open={open}
      />
      <button
        className="drawer-toggle"
        disabled={!tape}
        aria-expanded={open}
        title="Topic timeline"
        onClick={() => toggle(!open)}
      >
        {open ? <ChevronDown /> : <ChevronUp />}
      </button>
    </footer>
  );
}
