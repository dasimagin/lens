import { shortcut, steps, stepLabel } from "./shortcuts";
import "./Player.css";
import { Timeline } from "./Timeline";
import { useState, useEffect, useEffectEvent, useRef } from "react";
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
}) {
  const [open, toggle] = useState(false);
  const [running, play] = useState(false);
  const [speed, setSpeed] = useState(1);
  const end = tape?.duration ?? 0;
  const anchor = useRef({ time: 0, now: 0 });
  function position(value: number) {
    anchor.current = { time: value, now: performance.now() };
    seek(value);
  }
  function togglePlayback() {
    if (!running) position(time === end ? 0 : time);
    play(!running);
  }
  function rate(value: number) {
    if (running) position(time);
    setSpeed(value);
  }
  useEffect(() => {
    if (!running) return;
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
  }, [running, speed, end, seek]);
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
    else if (action.time !== undefined) position(action.time);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
  function jump(t: number) {
    play(false);
    seek(t);
  }
  return (
    <>
      <footer className="player">
        <div className="transport">
          <button disabled={!end} title="Start" onClick={() => jump(0)}>
            <SkipBack />
          </button>
          <button
            disabled={!end}
            className="play"
            title={running ? "Pause" : "Play"}
            onClick={togglePlayback}
          >
            {running ? <Pause /> : <Play />}
          </button>
          <button disabled={!end} title="End" onClick={() => jump(end)}>
            <SkipForward />
          </button>
        </div>
        <button
          className="speed"
          title="Speed"
          onClick={() => rate(speed === 4 ? 0.25 : speed * 2)}
        >
          {speed}x
        </button>
        <label
          className="clock-select"
          title={tape?.clock === "source" ? "Source time" : "Publish time"}
        >
          <time className="elapsed">{clock(time)}</time>
          <ChevronDown />
          <select
            aria-label="Time basis"
            disabled={!tape}
            value={tape?.clock ?? "publish"}
            onChange={(e) => {
              e.currentTarget.blur();
              if (!tape) return;
              const next = tape.select(
                e.currentTarget.value === "source" ? "source" : "publish",
              );
              position(Math.min(time, next.duration));
              changeClock(next);
            }}
          >
            <option value="publish">Publish time</option>
            <option value="source">Source time</option>
          </select>
        </label>
        <select
          aria-label="Jump step"
          title="Jump step"
          value={step}
          onChange={(e) => {
            setStep(Number(e.target.value));
            e.currentTarget.blur();
          }}
        >
          {steps.map((ms) => (
            <option key={ms} value={ms}>
              {stepLabel(ms)}
            </option>
          ))}
        </select>
        <div className="scrub">
          <div className="rail">
            <div
              className="played"
              style={{ width: end ? (time / end) * 100 + "%" : "0%" }}
            />
            {data && end > 0 && (
              <div
                className="cached"
                style={{
                  left: (data.start / end) * 100 + "%",
                  width: ((data.end - data.start) / end) * 100 + "%",
                }}
              />
            )}
          </div>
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
        <button
          aria-expanded={open}
          title="Topic timeline"
          onClick={() => toggle(!open)}
        >
          {open ? <ChevronDown /> : <ChevronUp />}
        </button>
      </footer>
      {open && data && tape && time >= data.start && time <= data.end && (
        <Timeline tape={tape} data={data} time={time} jump={jump} />
      )}
    </>
  );
}
