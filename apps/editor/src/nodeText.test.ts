import { sampleProject } from "@questmaker/core";
import { expect, it } from "vitest";
import { describeNode, nodeRows } from "./nodeText";

const [gate, hunt] = sampleProject.quests;
const rows = (quest: typeof gate, nodeId: string) =>
  nodeRows(sampleProject, quest!.nodes.find((n) => n.id === nodeId)!);

it("describes nodes using the names of what they refer to", () => {
  expect(rows(hunt, "start").map((r) => r.text)).toEqual([
    "Starts automatically",
    "If Entered city == yes",
  ]);
  expect(rows(hunt, "reward").map((r) => r.text)).toEqual([
    "Take 2 × Wolf Pelt",
    "Give 50 × Gold",
  ]);
  expect(rows(gate, "met")).toEqual([
    { text: "If Has met guard == no", output: "firstTime" },
    { text: "Otherwise", output: "default" },
  ]);
});

it("marks references to deleted definitions", () => {
  const node = hunt!.nodes.find((n) => n.id === "defeat")!;
  expect(describeNode({ ...sampleProject, characters: [] }, node)).toBe(
    "Objective (Defeat 2 wolves, Defeat 2 × (missing))",
  );
});
