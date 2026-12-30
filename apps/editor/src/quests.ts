import { findUsages, type Quest } from "@questmaker/core";
import { useProject } from "./store/project";
import { useUi } from "./store/ui";

export function createQuest(name: string): Quest {
  return {
    id: crypto.randomUUID(),
    name,
    description: "",
    nodes: [
      {
        id: crypto.randomUUID(),
        type: "start",
        position: { x: 0, y: 0 },
        data: { autoStart: false, requires: { match: "all", conditions: [] } },
      },
    ],
    edges: [],
  };
}

export function addQuest() {
  const { project, update } = useProject.getState();
  const quest = createQuest(`Quest ${project.quests.length + 1}`);
  update((draft) => {
    draft.quests.push(quest);
  });
  useUi.getState().openQuest(quest.id);
}

export function editQuest(questId: string, field: "name" | "description", value: string) {
  useProject.getState().update((project) => {
    const quest = project.quests.find((q) => q.id === questId);
    if (quest) quest[field] = value;
  }, `quest.${questId}.${field}`);
}

export function renameQuest(questId: string, name: string) {
  editQuest(questId, "name", name);
}

export function deleteQuest(questId: string) {
  const { project, update } = useProject.getState();
  const quest = project.quests.find((q) => q.id === questId);
  if (!quest) return;
  const usages = findUsages(project, "quests", questId).filter((u) => u.questId !== questId);
  const warning = usages.length > 0 ? ` Other quests check it in ${usages.length} node(s).` : "";
  if (!window.confirm(`Delete "${quest.name}"?${warning}`)) return;
  update((draft) => {
    draft.quests = draft.quests.filter((q) => q.id !== questId);
  });
}
