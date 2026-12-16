import { Check, ChevronDown } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import { steps, stepLabel } from "./shortcuts";
import type { Clock } from "../tape/format";

function Menu({
  title,
  label,
  children,
}: {
  title: string;
  label: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const popup = useRef<HTMLDivElement>(null);
  return (
    <>
      <button
        className="player-choice"
        title={title}
        aria-label={title}
        popoverTarget={id}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const menu = popup.current!;
          const above = rect.top > innerHeight - rect.bottom;
          menu.style.left =
            Math.max(5, Math.min(rect.left, innerWidth - 191)) + "px";
          menu.style.bottom = above
            ? innerHeight - rect.top + 7 + "px"
            : "auto";
          menu.style.top = above ? "auto" : rect.bottom + 7 + "px";
          menu.style.maxHeight =
            Math.max(0, (above ? rect.top : innerHeight - rect.bottom) - 16) +
            "px";
        }}
      >
        {label}
        <ChevronDown />
      </button>
      <div
        className="player-menu"
        popover="auto"
        ref={popup}
        id={id}
        role="group"
        aria-label={title}
        onClick={(e) => {
          if ((e.target as Element).closest("button"))
            e.currentTarget.hidePopover();
        }}
      >
        {children}
      </div>
    </>
  );
}
function Option({
  selected,
  choose,
  children,
}: {
  selected: boolean;
  choose: () => void;
  children: ReactNode;
}) {
  return (
    <button aria-pressed={selected} onClick={choose}>
      {children}
      {selected && <Check />}
    </button>
  );
}
type Props = {
  speed: number;
  rate: (speed: number) => void;
  elapsed: string;
  clock: Clock;
  select: (clock: Clock) => void;
  step: number;
  setStep: (ms: number) => void;
};
export function PlayerMenus({
  speed,
  rate,
  elapsed,
  clock,
  select,
  step,
  setStep,
}: Props) {
  return (
    <>
      <Menu title="Playback speed" label={speed + "x"}>
        {[0.25, 0.5, 1, 2, 4].map((value) => (
          <Option
            key={value}
            selected={value === speed}
            choose={() => rate(value)}
          >
            {value}x
          </Option>
        ))}
      </Menu>
      <Menu
        title="Time settings"
        label={<time className="elapsed">{elapsed}</time>}
      >
        <div className="options-title">Time basis</div>
        <Option selected={clock === "publish"} choose={() => select("publish")}>
          Publish time
        </Option>
        <Option selected={clock === "source"} choose={() => select("source")}>
          Source time
        </Option>
        <div className="options-title">Jump step</div>
        {steps.map((value) => (
          <Option
            key={value}
            selected={value === step}
            choose={() => setStep(value)}
          >
            {stepLabel(value)}
          </Option>
        ))}
      </Menu>
    </>
  );
}
