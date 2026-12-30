import type { Quest } from "@questmaker/core";
import { create } from "zustand";
import { useProject } from "./project";

export const VIEWS = [
  { id: "quests", label: "Quests" },
  { id: "items", label: "Items" },
  { id: "characters", label: "Characters" },
  { id: "variables", label: "Variables" },
  { id: "locations", label: "Locations" },
] as const;

export type View = (typeof VIEWS)[number]["id"];

interface UiStore {
  notice?: string;
  setNotice(notice: string | undefined): void;
  questId?: string;
  view: View;
  setView(view: View): void;
  /** A node the canvas should bring into view once it can. */
  focusNodeId?: string;
  clearFocus(): void;
  openQuest(questId: string, focusNodeId?: string): void;
}

export const useUi = create<UiStore>()((set) => ({
  setNotice: (notice) => set({ notice }),
  view: "quests",
  setView: (view) => set({ view }),
  clearFocus: () => set({ focusNodeId: undefined }),
  openQuest: (questId, focusNodeId) => set({ questId, focusNodeId, view: "quests" }),
}));

/** The open quest. Falls back to the first one, since undo can remove any quest. */
export function useCurrentQuest(): Quest | undefined {
  const questId = useUi((s) => s.questId);
  return useProject(({ project: { quests } }) => quests.find((q) => q.id === questId) ?? quests[0]);
}
