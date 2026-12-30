import type { NodeOf, NodeType, QuestNode } from "@questmaker/core";

const newId = () => crypto.randomUUID();

const createData: { [T in NodeType]: () => NodeOf<T>["data"] } = {
  start: () => ({ autoStart: false, requires: { match: "all", conditions: [] } }),
  condition: () => ({ routes: [{ id: newId(), when: { match: "all", conditions: [] } }] }),
  split: () => ({}),
  join: () => ({ mode: "all" }),
  end: () => ({ outcome: "completed" }),
  dialogue: () => ({ text: "" }),
  choice: () => ({
    options: [
      { id: newId(), text: "Yes" },
      { id: newId(), text: "No" },
    ],
  }),
  objective: () => ({ kind: "custom", title: "New objective" }),
  action: () => ({ effects: [] }),
};

/** A new node with the simplest valid contents. */
export function createNode(type: NodeType, position: { x: number; y: number }): QuestNode {
  return { id: newId(), type, position, data: createData[type]() } as QuestNode;
}
