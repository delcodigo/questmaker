import type { Quest } from "@questmaker/core";
import { create } from "zustand";
import { useProject } from "./project";

interface UiStore {
  notice?: string;
  setNotice(notice: string | undefined): void;
  questId?: string;
  openQuest(questId: string): void;
}

export const useUi = create<UiStore>()((set) => ({
  setNotice: (notice) => set({ notice }),
  openQuest: (questId) => set({ questId }),
}));

/** The open quest. Falls back to the first one, since undo can remove any quest. */
export function useCurrentQuest(): Quest | undefined {
  const questId = useUi((s) => s.questId);
  return useProject(({ project: { quests } }) => quests.find((q) => q.id === questId) ?? quests[0]);
}
