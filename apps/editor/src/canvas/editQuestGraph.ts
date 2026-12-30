import type { NodeType, Quest } from "@questmaker/core";
import { useProject } from "../store/project";
import { createNode } from "./createNode";

type Position = { x: number; y: number };

const GRID = 20;
const snap = (value: number) => Math.round(value / GRID) * GRID;

function updateQuest(questId: string, recipe: (quest: Quest) => void, mergeKey?: string) {
  useProject.getState().update((project) => {
    const quest = project.quests.find((q) => q.id === questId);
    if (quest) recipe(quest);
  }, mergeKey);
}

/** Adds a node near `at`, moved aside if one is already there. Returns its id. */
export function addNode(questId: string, type: NodeType, at: Position): string {
  const position = { x: snap(at.x), y: snap(at.y) };
  const node = createNode(type, position);
  updateQuest(questId, (quest) => {
    while (quest.nodes.some((n) => n.position.x === position.x && n.position.y === position.y)) {
      position.x += GRID * 2;
      position.y += GRID * 2;
    }
    quest.nodes.push({ ...node, position });
  });
  return node.id;
}

export function moveNodes(questId: string, moved: { id: string; position: Position }[]) {
  const ids = moved.map((m) => m.id).join();
  updateQuest(
    questId,
    (quest) => {
      for (const { id, position } of moved) {
        const node = quest.nodes.find((n) => n.id === id);
        if (!node) continue;
        node.position.x = position.x;
        node.position.y = position.y;
      }
    },
    `move.${questId}.${ids}`,
  );
}

/** Deletes nodes and edges, along with every edge attached to a deleted node. */
export function deleteFromQuest(questId: string, nodeIds: string[], edgeIds: string[]) {
  const nodes = new Set(nodeIds);
  const edges = new Set(edgeIds);
  updateQuest(questId, (quest) => {
    quest.nodes = quest.nodes.filter((n) => !nodes.has(n.id));
    quest.edges = quest.edges.filter(
      (e) => !edges.has(e.id) && !nodes.has(e.source) && !nodes.has(e.target),
    );
  });
}
