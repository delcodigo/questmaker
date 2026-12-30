import { expect, it } from "vitest";
import { outputHandles } from "./graph";
import { projectSchema } from "./project";
import { sampleProject } from "./sample";

it("is a valid project whose edges all leave from real outputs", () => {
  expect(projectSchema.parse(sampleProject)).toEqual(sampleProject);
  for (const quest of sampleProject.quests) {
    for (const edge of quest.edges) {
      const source = quest.nodes.find((n) => n.id === edge.source)!;
      expect(outputHandles(source)).toContain(edge.sourceHandle);
    }
  }
});
