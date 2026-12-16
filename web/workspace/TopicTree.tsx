import { ChevronDown, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import type { Topic } from "../tape/format";
import { topicTree, type Branch } from "./topics";
import "./TopicTree.css";

type Props = {
  topics: Topic[];
  selection?: string[] | null;
  toggle?: (names: string[]) => void;
};

export function TopicTree({ topics, selection, toggle }: Props) {
  const tree = useMemo(() => topicTree(topics), [topics]);
  const [collapsed, setCollapsed] = useState(new Set<string>());
  const selected = selection && new Set(selection);
  function row(node: Branch, depth: number, onlyLeaf = false): React.ReactNode {
    const folder = node.children.size > 0 && !onlyLeaf;
    const items = onlyLeaf ? [node.leaf!] : node.topics;
    const count = selected
      ? items.filter((t) => selected.has(t.name)).length
      : items.length;
    const closed = collapsed.has(node.path);
    const names = () => items.map((t) => t.name);
    const expand = () => {
      const next = new Set(collapsed);
      if (closed) next.delete(node.path);
      else next.add(node.path);
      setCollapsed(next);
    };
    return (
      <div key={(onlyLeaf ? "leaf:" : "node:") + node.path}>
        <div
          className="topic-row"
          style={{ paddingLeft: depth * 12 }}
          draggable={!toggle}
          onDragStart={(e) => {
            if (!toggle)
              e.dataTransfer.setData(
                "application/x-lens-topics",
                JSON.stringify(names()),
              );
          }}
        >
          {folder ? (
            <button
              aria-label={node.path || "Topics"}
              aria-expanded={!closed}
              onClick={expand}
            >
              {closed ? <ChevronRight /> : <ChevronDown />}
            </button>
          ) : (
            <i />
          )}
          <label
            title={node.path || "All topics"}
            onClick={!toggle && folder ? expand : undefined}
          >
            {toggle && (
              <input
                type="checkbox"
                checked={count === items.length}
                ref={(el) => {
                  if (el) el.indeterminate = count > 0 && count < items.length;
                }}
                onChange={() => toggle(names())}
              />
            )}
            <span>{onlyLeaf ? node.path : node.label}</span>
            {!toggle && (
              <small>{items.reduce((sum, t) => sum + t.count, 0)}</small>
            )}
          </label>
        </div>
        {folder && !closed && (
          <>
            {node.leaf && row(node, depth + 1, true)}
            {[...node.children.values()].map((child) => row(child, depth + 1))}
          </>
        )}
      </div>
    );
  }
  if (!topics.length) return <p>No topics</p>;
  return (
    <div className="topic-tree">
      {toggle
        ? row(tree, 0)
        : [...tree.children.values()].map((child) => row(child, 0))}
    </div>
  );
}
