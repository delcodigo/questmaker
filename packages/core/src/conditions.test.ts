import { expect, it } from "vitest";
import { checkConditions } from "./conditions";
import type { Condition } from "./logic";
import { createQuestState, type GameState } from "./state";

const state: GameState = {
  variables: { level: 5, name: "Ana" },
  inventory: { gold: 10 },
  quests: { done: { ...createQuestState(), status: "completed" } },
  nextTokenId: 1,
};
const check = (condition: Condition) =>
  checkConditions(state, { match: "all", conditions: [condition] });

it("compares variables", () => {
  const variable = (op: "==" | "!=" | ">" | ">=" | "<" | "<=", value: number | string) =>
    check({ type: "variable", variableId: "level", op, value });
  expect(variable("==", 5)).toBe(true);
  expect(variable("!=", 5)).toBe(false);
  expect(variable(">", 5)).toBe(false);
  expect(variable(">=", 5)).toBe(true);
  expect(variable("<", 6)).toBe(true);
  expect(variable("<=", 4)).toBe(false);
  expect(variable("<", "6")).toBe(false);
});

it("compares item counts, treating missing items as zero", () => {
  expect(check({ type: "item", itemId: "gold", op: ">=", count: 10 })).toBe(true);
  expect(check({ type: "item", itemId: "key", op: "==", count: 0 })).toBe(true);
});

it("checks quest status", () => {
  expect(check({ type: "quest", questId: "done", status: "completed" })).toBe(true);
  expect(check({ type: "quest", questId: "unknown", status: "inactive" })).toBe(true);
});

it("combines conditions with all or any", () => {
  const conditions: Condition[] = [
    { type: "variable", variableId: "name", op: "==", value: "Ana" },
    { type: "variable", variableId: "name", op: "==", value: "Ben" },
  ];
  expect(checkConditions(state, { match: "all", conditions })).toBe(false);
  expect(checkConditions(state, { match: "any", conditions })).toBe(true);
  expect(checkConditions(state, { match: "any", conditions: [] })).toBe(true);
});
