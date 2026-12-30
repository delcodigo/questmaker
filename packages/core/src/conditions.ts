import type { VariableValue } from "./definitions";
import type { Comparison, Condition, ConditionGroup } from "./logic";
import type { GameState } from "./state";

/** Ordering comparisons only pass between numbers. */
function compare(a: VariableValue | undefined, op: Comparison, b: VariableValue): boolean {
  if (op === "==") return a === b;
  if (op === "!=") return a !== b;
  if (typeof a !== "number" || typeof b !== "number") return false;
  switch (op) {
    case ">":
      return a > b;
    case ">=":
      return a >= b;
    case "<":
      return a < b;
    case "<=":
      return a <= b;
  }
}

function checkCondition(state: GameState, condition: Condition): boolean {
  switch (condition.type) {
    case "variable":
      return compare(state.variables[condition.variableId], condition.op, condition.value);
    case "item":
      return compare(state.inventory[condition.itemId] ?? 0, condition.op, condition.count);
    case "quest":
      return (state.quests[condition.questId]?.status ?? "inactive") === condition.status;
  }
}

export function checkConditions(state: GameState, group: ConditionGroup): boolean {
  if (group.conditions.length === 0) return true;
  return group.match === "all"
    ? group.conditions.every((c) => checkCondition(state, c))
    : group.conditions.some((c) => checkCondition(state, c));
}
