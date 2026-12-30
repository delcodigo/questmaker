import { createProject } from "@questmaker/core";
import { beforeEach, expect, it } from "vitest";
import { useProject } from "./project";

beforeEach(() => useProject.setState({ project: createProject("Test") }));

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
