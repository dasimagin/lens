import type { Topic } from "../tape/format";
import type { Panel } from "./layout";

export type Branch = {
  path: string;
  label: string;
  topics: Topic[];
  children: Map<string, Branch>;
  leaf?: Topic;
};

function branch(path: string, label: string): Branch {
  return { path, label, topics: [], children: new Map() };
}

export function topicTree(topics: Topic[]) {
  const root = branch("", "Topics");
  for (const topic of topics) {
    let node = root;
    root.topics.push(topic);
    const segments = topic.name.split("/");
    for (let i = 0; i < segments.length; i++) {
      if (i === 0 && !segments[i] && segments.length > 1) continue;
      const path = segments.slice(0, i + 1).join("/");
      let child = node.children.get(path);
      if (!child) {
        child = branch(path, segments[i] || "/");
        node.children.set(path, child);
      }
      node = child;
      node.topics.push(topic);
    }
    node.leaf = topic;
  }
  return root;
}

export function toggleBranch(
  panel: Panel,
  names: string[],
  available: string[],
) {
  const selected = new Set(panel.topics ?? available);
  const remove = names.every((name) => selected.has(name));
  for (const name of names) {
    if (remove) selected.delete(name);
    else selected.add(name);
  }
  return { ...panel, topics: [...selected] };
}
