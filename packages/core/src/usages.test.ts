import { expect, it } from "vitest";
import { sampleProject } from "./sample";
import { type DefinitionList, findUsages } from "./usages";

const usedBy = (list: DefinitionList, id: string) =>
  findUsages(sampleProject, list, id).map((u) => `${u.questId}/${u.nodeId}`);

it("finds references in conditions, effects, dialogue and objectives", () => {
  expect(usedBy("variables", "enteredCity")).toEqual(["gate/enter", "hunt/start"]);
  expect(usedBy("variables", "metGuard")).toEqual(["gate/met", "gate/remember"]);
  expect(usedBy("items", "pass")).toEqual(["gate/business"]);
  expect(usedBy("items", "pelt")).toEqual(["hunt/collect", "hunt/reward"]);
  expect(usedBy("characters", "guard")).toHaveLength(4);
  expect(usedBy("characters", "wolf")).toEqual(["hunt/defeat"]);
  expect(usedBy("locations", "forest")).toEqual(["hunt/forest"]);
});

it("does not mix up lists that share an id", () => {
  expect(usedBy("items", "forest")).toEqual([]);
});
