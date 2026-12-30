import { describe, expect, it } from "vitest";
import { createProject, parseProject, projectSchema, serializeProject } from "./project";

it("creates a valid empty project", () => {
  const project = createProject("New");
  expect(projectSchema.parse(project)).toEqual(project);
});

describe("parseProject", () => {
  const project = createProject("Test");
  const item = { id: "a", name: "A", description: "", keyItem: true, stackable: false };
  const position = { x: 0, y: 0 };
  const quest = {
    id: "q",
    name: "Q",
    description: "",
    nodes: [{ id: "s", type: "split", position, data: {} }],
    edges: [{ id: "e", source: "s", sourceHandle: "out", target: "s" }],
  };
  const parse = (changes: object) => parseProject(JSON.stringify({ ...project, ...changes }));

  it("reads back what was saved", () => {
    const full = parse({ items: [item], quests: [quest] });
    expect(parseProject(serializeProject(full))).toEqual(full);
  });

  it("rejects duplicate ids", () => {
    expect(() => parse({ items: [item, item] })).toThrow(/Duplicate id/);
    const nodes = [...quest.nodes, ...quest.nodes];
    expect(() => parse({ quests: [{ ...quest, nodes }] })).toThrow(/Duplicate id/);
  });

  it("rejects edges to missing nodes", () => {
    const edges = [{ ...quest.edges[0], target: "gone" }];
    expect(() => parse({ quests: [{ ...quest, edges }] })).toThrow(/Unknown node "gone"/);
  });

  it("explains files it cannot read", () => {
    expect(() => parseProject("{")).toThrow(/not a valid JSON/);
    expect(() => parseProject("null")).toThrow(/not a Questmaker project/);
    expect(() => parse({ formatVersion: 99 })).toThrow(/format 99 is not supported/);
  });
});
