import { useId, type ReactNode } from "react";

export function Popup({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <>
      <button
        title={title}
        aria-label={title}
        popoverTarget={id}
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          const popup = document.getElementById(id)!;
          const below = innerHeight - bounds.bottom;
          const above = bounds.top > below && below < 260;
          popup.style.right =
            Math.max(6, Math.min(innerWidth - 226, innerWidth - bounds.right)) +
            "px";
          popup.style.top = above ? "auto" : bounds.bottom + 4 + "px";
          popup.style.bottom = above
            ? innerHeight - bounds.top + 4 + "px"
            : "auto";
          popup.style.maxHeight =
            Math.max(0, (above ? bounds.top : below) - 12) + "px";
        }}
      >
        {icon}
      </button>
      <div
        className="panel-options"
        id={id}
        popover="auto"
        aria-label={title}
        role="group"
        onDragStart={(e) => e.stopPropagation()}
        onClick={(e) => {
          if ((e.target as Element).closest("button:not([aria-expanded])"))
            e.currentTarget.hidePopover();
        }}
      >
        {children}
      </div>
    </>
  );
}
