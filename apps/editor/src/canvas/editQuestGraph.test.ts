import { nodeSchema, projectSchema, sampleProject } from "@questmaker/core";
import { beforeEach, expect, it } from "vitest";
import { NODE_LABELS } from "../nodeText";
import { useProject } from "../store/project";
import { createNode } from "./createNode";
import { addNode, deleteFromQuest, moveNodes } from "./editQuestGraph";

const gate = () => useProject.getState().project.quests[0]!;

beforeEach(() => {
  useProject.setState({ ...useProject.getInitialState(), project: sampleProject }, true);
});

it("creates valid nodes of every type", () => {
  for (const type of Object.keys(NODE_LABELS) as (keyof typeof NODE_LABELS)[]) {
    const node = createNode(type, { x: 0, y: 0 });
    expect(nodeSchema.parse(node)).toEqual(node);
  }
});

it("adds nodes on the grid without covering another", () => {
  const first = addNode("gate", "dialogue", { x: 1003, y: 1009 });
  const second = addNode("gate", "dialogue", { x: 1003, y: 1009 });
  const positionOf = (id: string) => gate().nodes.find((n) => n.id === id)!.position;
  expect(positionOf(first)).toEqual({ x: 1000, y: 1000 });
  expect(positionOf(second)).toEqual({ x: 1040, y: 1040 });
});

it("deletes nodes along with their edges, as one undo step", () => {
  deleteFromQuest("gate", ["halt"], []);
  const { project, undo } = useProject.getState();
  expect(projectSchema.safeParse(project).success).toBe(true);
  expect(gate().edges.some((e) => e.source === "halt" || e.target === "halt")).toBe(false);
  undo();
  expect(useProject.getState().project).toBe(sampleProject);
});

it("does not record a move that ends where it began", () => {
  moveNodes("gate", [{ id: "start", position: { ...gate().nodes[0]!.position } }]);
  expect(useProject.getState().past).toEqual([]);
  moveNodes("gate", [{ id: "start", position: { x: 20, y: 40 } }]);
  expect(gate().nodes[0]!.position).toEqual({ x: 20, y: 40 });
});
