import { parseProject, type Project, serializeProject } from "@questmaker/core";
import { isUnsaved, useProject } from "./store/project";
import { useUi } from "./store/ui";

const KEY = "questmaker.autosave";
const UNREADABLE_KEY = "questmaker.autosave.unreadable";
const DELAY_MS = 500;

type Store = Pick<Storage, "getItem" | "setItem">;

export function restoreAutosave(storage: Store) {
  const text = storage.getItem(KEY);
  if (text === null) return;
  try {
    const { project: json, unsaved } = JSON.parse(text) as { project: string; unsaved: boolean };
    const project = parseProject(json);
    useProject.setState(unsaved ? { project } : { project, saved: project });
  } catch {
    // Set it aside, because the next autosave overwrites the original.
    storage.setItem(UNREADABLE_KEY, text);
    useUi
      .getState()
      .setNotice(`Your last session could not be restored. A copy is kept as "${UNREADABLE_KEY}".`);
  }
}

/** Saves shortly after each change, and right away when the page is closed or hidden. */
export function startAutosave(storage: Store) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let written: { project: Project; unsaved: boolean } = read();

  function read() {
    const state = useProject.getState();
    return { project: state.project, unsaved: isUnsaved(state) };
  }

  function flush() {
    clearTimeout(timer);
    const current = read();
    if (current.project === written.project && current.unsaved === written.unsaved) return;
    try {
      const project = serializeProject(current.project);
      storage.setItem(KEY, JSON.stringify({ project, unsaved: current.unsaved }));
      written = current;
    } catch {
      useUi.getState().setNotice("Autosave failed. Save the project to a file to keep your work.");
    }
  }

  useProject.subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(flush, DELAY_MS);
  });
  globalThis.addEventListener?.("pagehide", flush);
  globalThis.document?.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}
