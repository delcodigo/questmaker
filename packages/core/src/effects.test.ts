import { expect, it } from "vitest";
import { applyEffect } from "./effects";
import type { GameState } from "./state";

const createGame = (): GameState => ({
  variables: { level: 1, name: "Ana" },
  inventory: { gold: 5 },
  quests: {},
  nextTokenId: 1,
});

it("sets and adds to variables", () => {
  const state = createGame();
  applyEffect(state, { type: "setVariable", variableId: "name", value: "Ben" });
  applyEffect(state, { type: "addToVariable", variableId: "level", amount: 2 });
  expect(state.variables).toEqual({ level: 3, name: "Ben" });
});

it("gives and takes items", () => {
  const state = createGame();
  applyEffect(state, { type: "giveItem", itemId: "key", count: 1 });
  applyEffect(state, { type: "takeItem", itemId: "gold", count: 2 });
  expect(state.inventory).toEqual({ gold: 3, key: 1 });
});

it("warns when an effect cannot apply fully", () => {
  const state = createGame();
  const add = applyEffect(state, { type: "addToVariable", variableId: "name", amount: 1 });
  expect(add).toMatch(/not a number/);
  expect(applyEffect(state, { type: "takeItem", itemId: "gold", count: 9 })).toMatch(/Only 5 of 9/);
  expect(state).toEqual({ ...createGame(), inventory: { gold: 0 } });
});
