import { projectSchema } from "@questmaker/core";
import { beforeEach, expect, it, vi } from "vitest";
import { addQuest, deleteQuest, renameQuest } from "./quests";
import { useProject } from "./store/project";
import { useUi } from "./store/ui";

beforeEach(() => {
  useProject.setState(useProject.getInitialState(), true);
  vi.stubGlobal("window", { confirm: () => true });
});

it("adds, renames and deletes quests", () => {
  addQuest();
  const { project } = useProject.getState();
  expect(projectSchema.parse(project)).toEqual(project);
  const { id } = project.quests[0]!;
  expect(useUi.getState().questId).toBe(id);
  renameQuest(id, "Rescue");
  expect(useProject.getState().project.quests[0]!.name).toBe("Rescue");
  deleteQuest(id);
  expect(useProject.getState().project.quests).toEqual([]);
  useProject.getState().undo();
  expect(useProject.getState().project.quests[0]!.name).toBe("Rescue");
});
