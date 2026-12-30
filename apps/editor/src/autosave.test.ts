import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { restoreAutosave, startAutosave } from "./autosave";
import { isUnsaved, useProject } from "./store/project";
import { useUi } from "./store/ui";

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}
const reset = () => {
  useProject.setState(useProject.getInitialState(), true);
  useUi.setState(useUi.getInitialState(), true);
};

beforeEach(() => {
  vi.useFakeTimers();
  reset();
});
afterEach(() => vi.useRealTimers());

it("restores the project and whether it was saved", () => {
  const storage = fakeStorage();
  startAutosave(storage);
  useProject.getState().update((project) => {
    project.name = "Kept";
  });
  vi.runAllTimers();
  reset();
  restoreAutosave(storage);
  expect(useProject.getState().project.name).toBe("Kept");
  expect(isUnsaved(useProject.getState())).toBe(true);

  useProject.getState().markSaved();
  vi.runAllTimers();
  reset();
  restoreAutosave(storage);
  expect(isUnsaved(useProject.getState())).toBe(false);
});

it("sets unreadable data aside instead of losing it", () => {
  const storage = fakeStorage();
  storage.setItem("questmaker.autosave", "broken");
  restoreAutosave(storage);
  expect([...storage.data.values()]).toEqual(["broken", "broken"]);
  expect(useUi.getState().notice).toMatch(/could not be restored/);
});

it("reports when saving fails", () => {
  const full = () => {
    throw new Error("Quota exceeded");
  };
  startAutosave({ getItem: () => null, setItem: full });
  useProject.getState().update((project) => {
    project.name = "Big";
  });
  vi.runAllTimers();
  expect(useUi.getState().notice).toMatch(/Autosave failed/);
});
