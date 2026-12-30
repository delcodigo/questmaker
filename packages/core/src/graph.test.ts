import { expect, it } from "vitest";
import { nodeSchema, outputHandles } from "./graph";

const position = { x: 0, y: 0 };
const always = { match: "all", conditions: [] };
const handles = (node: object) => outputHandles(nodeSchema.parse({ id: "n", position, ...node }));

it("gives each node type its outputs", () => {
  expect(handles({ type: "split", data: {} })).toEqual(["out"]);
  expect(handles({ type: "end", data: { outcome: "failed" } })).toEqual([]);
  expect(handles({ type: "condition", data: { routes: [{ id: "a", when: always }] } })).toEqual([
    "a",
    "default",
  ]);
  expect(handles({ type: "choice", data: { options: [{ id: "yes", text: "Yes" }] } })).toEqual([
    "yes",
  ]);
});
