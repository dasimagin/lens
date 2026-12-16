import { stepLabel } from "./shortcuts";

export function Shortcuts({ step }: { step: number }) {
  return (
    <div
      className="menu shortcuts"
      role="group"
      aria-label="Keyboard shortcuts"
    >
      <div className="options-title">Keyboard shortcuts</div>
      <div>
        Play / pause <kbd>Space</kbd>
      </div>
      <div>
        Faster <kbd>&uarr;</kbd>
      </div>
      <div>
        Slower <kbd>&darr;</kbd>
      </div>
      <div>
        Jump {stepLabel(step)} <kbd>&larr;</kbd>
        <kbd>&rarr;</kbd>
      </div>
      <div>
        Jump {stepLabel(step * 5)} <kbd>Shift</kbd>
        <kbd>&larr;</kbd>
        <kbd>&rarr;</kbd>
      </div>
    </div>
  );
}
