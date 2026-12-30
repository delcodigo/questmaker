import { expect, it } from "vitest";
import { sampleProject } from "./sample";
import { createState } from "./state";

it("starts from variable defaults with no items or active quests", () => {
  const state = createState(sampleProject);
  expect(state.variables).toEqual({ metGuard: false, enteredCity: false });
  expect(state.inventory).toEqual({});
  expect(Object.values(state.quests).map((q) => q.status)).toEqual(["inactive", "inactive"]);
});
