import { layout, panel, split, type Layout } from "./layout";
import { decodeLayout, encodeLayout } from "./layoutJson";

export type Library = { items: Layout[]; active: number; demoSeeded: boolean };
export function initialLibrary(demo: boolean, stored: string | null): Library {
  let library: Library;
  if (stored) {
    const saved = JSON.parse(stored);
    if (
      !Array.isArray(saved?.items) ||
      !Number.isInteger(saved.active) ||
      !saved.items[saved.active]
    )
      throw Error("Invalid saved layouts");
    library = {
      items: saved.items.map(decodeLayout),
      active: saved.active,
      demoSeeded: saved.demoSeeded === true,
    };
  } else {
    library = {
      items: [
        layout("Default"),
        layout("3D", panel("3D", null)),
        layout("2D", panel("2D", null)),
        layout("3D + 2D", split(panel("3D", null), panel("2D", null))),
      ],
      active: 0,
      demoSeeded: false,
    };
  }
  if (demo && !library.demoSeeded) {
    library.demoSeeded = true;
    library.active = library.items.length;
    library.items.push(
      layout(
        uniqueName(library, "Demo"),
        split(
          panel("Info"),
          split(panel("3D", null), panel("2D", null), "row", 0.69),
          "row",
          0.18,
        ),
      ),
    );
  }
  return library;
}

export function serialize(library: Library) {
  return JSON.stringify({ ...library, items: library.items.map(encodeLayout) });
}

export function uniqueName(library: Library, base: string, except = -1) {
  const taken = new Set(
    library.items.filter((_, i) => i !== except).map((l) => l.name),
  );
  let name = base;
  for (let n = 2; taken.has(name); n++) name = base + " " + n;
  return name;
}

export function setItem(library: Library, index: number, value: Layout) {
  const items = library.items.slice();
  items[index] = value;
  return { ...library, items };
}
export function removeItem(library: Library, index: number): Library {
  const items = library.items.filter((_, i) => i !== index);
  if (!items.length) items.push(layout("Default"));
  const active =
    library.active > index
      ? library.active - 1
      : Math.min(library.active, items.length - 1);
  return { ...library, items, active };
}
