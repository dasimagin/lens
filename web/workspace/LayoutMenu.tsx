import {
  Check,
  ChevronDown,
  Copy,
  Download,
  Ellipsis,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { layout, type Layout } from "./layout";
import { encodeLayout, decodeLayout } from "./layoutJson";
import { type Library, setItem, removeItem, uniqueName } from "./library";
import "./LayoutMenu.css";

type Props = {
  library: Library;
  change: (value: Library) => void;
  open: boolean;
  show: (open: boolean) => void;
  fail: (message: string) => void;
};

function download(item: Layout) {
  const blob = new Blob([JSON.stringify(encodeLayout(item), null, 2) + "\n"], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = item.name.replace(/[/\\]/g, "-") + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function LayoutMenu({ library, change, open, show, fail }: Props) {
  const { items, active } = library;
  const [actions, options] = useState(-1);
  const [editing, edit] = useState(-1);
  useEffect(() => {
    if (!open) {
      edit(-1);
      options(-1);
    }
  }, [open]);
  const file = useRef<HTMLInputElement>(null);
  const target = useRef(-1);
  function close() {
    options(-1);
    edit(-1);
    show(false);
  }
  function append(item: Layout) {
    change({ ...library, items: [...items, item], active: items.length });
    options(-1);
    edit(items.length);
  }
  async function read(selected: File, index: number) {
    try {
      const imported = decodeLayout(JSON.parse(await selected.text()));
      if (
        !window.confirm(
          'Replace "' + items[index].name + '" with "' + imported.name + '"?',
        )
      )
        return;
      imported.name = uniqueName(library, imported.name, index);
      change({ ...setItem(library, index, imported), active: index });
    } catch (e) {
      fail("Import failed. " + String(e));
    }
  }
  return (
    <div className="layouts">
      <input
        type="file"
        hidden
        ref={file}
        accept=".json,application/json"
        onChange={(e) => {
          const selected = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (selected) void read(selected, target.current);
        }}
      />
      <button
        title="Layouts"
        aria-expanded={open}
        onClick={() => {
          options(-1);
          edit(-1);
          show(!open);
        }}
      >
        <span>{items[active].name}</span>
        <ChevronDown />
      </button>
      {open && (
        <div className="menu layout-picker">
          <div className="layout-list">
            {items.map((item, i) => (
              <div key={i}>
                <div className="layout-row">
                  {editing === i ? (
                    <input
                      aria-label="Layout name"
                      defaultValue={item.name}
                      autoFocus
                      onFocus={(e) => {
                        e.target.select();
                        e.target.scrollIntoView({ block: "nearest" });
                      }}
                      onBlur={(e) => {
                        const name = e.currentTarget.value.trim();
                        if (name && name !== item.name)
                          change(
                            setItem(library, i, {
                              ...item,
                              name: uniqueName(library, name, i),
                            }),
                          );
                        edit(-1);
                      }}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing) return;
                        if (e.key === "Enter") e.currentTarget.blur();
                        if (e.key === "Escape") {
                          e.stopPropagation();
                          e.currentTarget.value = item.name;
                          e.currentTarget.blur();
                        }
                      }}
                    />
                  ) : (
                    <button
                      aria-pressed={i === active}
                      onClick={() => {
                        change({ ...library, active: i });
                        close();
                      }}
                    >
                      {i === active ? <Check /> : <i />}
                      <span>{item.name}</span>
                    </button>
                  )}
                  <button
                    title={item.name + " actions"}
                    aria-label={item.name + " actions"}
                    aria-expanded={actions === i}
                    onClick={() => options(actions === i ? -1 : i)}
                  >
                    <Ellipsis />
                  </button>
                </div>
                {actions === i && (
                  <div className="layout-actions">
                    <button
                      onClick={() => {
                        download(item);
                        close();
                      }}
                    >
                      <Download />
                      Export JSON
                    </button>
                    <button
                      onClick={() => {
                        target.current = i;
                        file.current?.click();
                        close();
                      }}
                    >
                      <Upload />
                      Import JSON...
                    </button>
                    <button
                      onClick={() => {
                        const copy = decodeLayout(encodeLayout(item));
                        copy.name = uniqueName(library, item.name + " copy");
                        append(copy);
                      }}
                    >
                      <Copy />
                      Duplicate
                    </button>
                    <button
                      onClick={() => {
                        options(-1);
                        edit(i);
                      }}
                    >
                      <Pencil />
                      Rename
                    </button>
                    <button
                      onClick={() => {
                        if (
                          window.confirm('Delete layout "' + item.name + '"?')
                        ) {
                          change(removeItem(library, i));
                          close();
                        }
                      }}
                    >
                      <Trash2 />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <button
            onClick={() => append(layout(uniqueName(library, "New layout")))}
          >
            <Plus />
            New layout
          </button>
        </div>
      )}
    </div>
  );
}
