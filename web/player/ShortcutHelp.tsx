import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { stepLabel } from "./shortcuts";

export function Shortcuts({
  step,
  close,
}: {
  step: number;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="shortcuts"
      aria-labelledby="help-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="help-content">
        <div className="help-heading">
          <strong id="help-title">Keyboard shortcuts</strong>
          <button aria-label="Close help" onClick={close}>
            <X />
          </button>
        </div>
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
        <div>
          Zoom timeline <kbd>Scroll</kbd>
        </div>
        <div>
          Pan timeline <kbd>Shift</kbd>
          <kbd>Drag</kbd>
        </div>
        <div>
          Reset zoom <kbd>Double-click</kbd>
        </div>
      </div>
    </dialog>
  );
}
