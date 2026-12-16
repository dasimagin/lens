import { useCallback, useEffect, useRef, useState } from "react";
import { initialLibrary, serialize } from "./library";

const key = "lens.layouts.v1";
export function useLayouts(demo: boolean) {
  const [error, setError] = useState("");
  const [library, setLibrary] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      try {
        return initialLibrary(demo, stored);
      } catch {
        // Preserve an unreadable library before writing defaults.
        if (stored) localStorage.setItem(key + ".backup", stored);
        return initialLibrary(demo, null);
      }
    } catch {
      return initialLibrary(demo, null);
    }
  });
  const latest = useRef(library);
  const timer = useRef<number | undefined>(undefined);
  const flush = useCallback(() => {
    if (timer.current === undefined) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    try {
      localStorage.setItem(key, serialize(latest.current));
    } catch {
      setError(
        "Cannot save layouts in this browser. Export JSON to keep your changes.",
      );
    }
  }, []);
  const schedule = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 200);
  }, [flush]);
  useEffect(() => {
    latest.current = library;
    schedule();
  }, [library, schedule]);
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);
  return { library, setLibrary, schedule, error, setError };
}
