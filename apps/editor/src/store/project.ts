import { createProject, type Project } from "@questmaker/core";
import { produce } from "immer";
import { create } from "zustand";

interface ProjectStore {
  project: Project;
  update(recipe: (project: Project) => void, mergeKey?: string): void;
}

export const useProject = create<ProjectStore>()((set) => ({
  project: createProject("Untitled project"),
  update: (recipe) => set((s) => ({ project: produce(s.project, recipe) })),
}));
