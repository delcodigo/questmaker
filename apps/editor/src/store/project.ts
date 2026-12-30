import { createProject, type Project } from "@questmaker/core";
import { produce } from "immer";
import { create } from "zustand";

const HISTORY_LIMIT = 200;
const MERGE_WINDOW_MS = 1000;

interface ProjectStore {
  project: Project;
  past: Project[];
  future: Project[];
  lastEdit?: { key: string; time: number };
  /** The project as last written to or read from a file. */
  saved: Project;
  /** Quick successive edits with the same mergeKey, such as typing, undo as one. */
  update(recipe: (project: Project) => void, mergeKey?: string): void;
  undo(): void;
  redo(): void;
  /** Replaces the project. This can be undone too. */
  load(project: Project): void;
  markSaved(): void;
}

const initial = createProject("Untitled project");

export const useProject = create<ProjectStore>()((set) => ({
  project: initial,
  past: [],
  future: [],
  saved: initial,

  update: (recipe, mergeKey) =>
    set((s) => {
      const project = produce(s.project, recipe);
      if (project === s.project) return s;
      const time = Date.now();
      const merge =
        mergeKey !== undefined &&
        s.lastEdit?.key === mergeKey &&
        time - s.lastEdit.time < MERGE_WINDOW_MS;
      return {
        project,
        past: merge ? s.past : [...s.past, s.project].slice(-HISTORY_LIMIT),
        future: [],
        lastEdit: mergeKey === undefined ? undefined : { key: mergeKey, time },
      };
    }),

  undo: () =>
    set((s) => {
      const project = s.past.at(-1);
      if (!project) return s;
      return {
        project,
        past: s.past.slice(0, -1),
        future: [s.project, ...s.future],
        lastEdit: undefined,
      };
    }),

  redo: () =>
    set((s) => {
      const [project, ...future] = s.future;
      if (!project) return s;
      return { project, past: [...s.past, s.project], future, lastEdit: undefined };
    }),

  load: (project) =>
    set((s) => ({
      project,
      saved: project,
      past: [...s.past, s.project].slice(-HISTORY_LIMIT),
      future: [],
      lastEdit: undefined,
    })),

  markSaved: () => set((s) => ({ saved: s.project })),
}));

export const isUnsaved = (s: ProjectStore) => s.project !== s.saved;
