import { expect, it } from "vitest";
import { createProject, projectSchema } from "./project";

it("creates a valid empty project", () => {
  const project = createProject("New");
  expect(projectSchema.parse(project)).toEqual(project);
});
