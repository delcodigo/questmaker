import { createProject } from "@questmaker/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isUnsaved, useProject } from "./project";

beforeEach(() => {
  vi.useFakeTimers();
  useProject.setState(useProject.getInitialState(), true);
});
afterEach(() => vi.useRealTimers());

const store = () => useProject.getState();
const rename = (name: string, mergeKey?: string) =>
  store().update((project) => {
    project.name = name;
  }, mergeKey);

it("updates without modifying the previous project", () => {
  const before = store().project;
  const { name } = before;
  rename("Renamed");
  expect(store().project.name).toBe("Renamed");
  expect(before.name).toBe(name);
});

describe("history", () => {
  it("undoes and redoes", () => {
    rename("A");
    rename("B");
    store().undo();
    expect(store().project.name).toBe("A");
    store().redo();
    expect(store().project.name).toBe("B");
    store().redo();
    expect(store().project.name).toBe("B");
  });

  it("drops the redo steps after a new edit", () => {
    rename("A");
    store().undo();
    rename("B");
    expect(store().future).toEqual([]);
  });

  it("ignores edits that change nothing", () => {
    rename(store().project.name);
    expect(store().past).toEqual([]);
  });

  it("merges quick edits with the same key only", () => {
    rename("A", "name");
    rename("AB", "name");
    expect(store().past).toHaveLength(1);
    vi.advanceTimersByTime(5000);
    rename("ABC", "name");
    expect(store().past).toHaveLength(2);
    rename("ABCD", "other");
    expect(store().past).toHaveLength(3);
    store().undo();
    rename("X", "other");
    store().undo();
    expect(store().project.name).toBe("ABC");
  });
});

it("tracks whether changes are saved, and can undo loading a project", () => {
  expect(isUnsaved(store())).toBe(false);
  rename("Mine");
  expect(isUnsaved(store())).toBe(true);
  store().markSaved();
  expect(isUnsaved(store())).toBe(false);

  store().load(createProject("Other"));
  expect(isUnsaved(store())).toBe(false);
  store().undo();
  expect(store().project.name).toBe("Mine");
  expect(isUnsaved(store())).toBe(true);
});
