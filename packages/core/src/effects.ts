import type { Effect } from "./logic";
import type { GameState } from "./state";

/** Applies an effect to `state` in place. Returns a warning if it could not apply fully. */
export function applyEffect(state: GameState, effect: Effect): string | undefined {
  const { variables, inventory } = state;
  switch (effect.type) {
    case "setVariable":
      variables[effect.variableId] = effect.value;
      return;
    case "addToVariable": {
      const current = variables[effect.variableId];
      if (typeof current !== "number") return `Variable "${effect.variableId}" is not a number`;
      variables[effect.variableId] = current + effect.amount;
      return;
    }
    case "giveItem":
      inventory[effect.itemId] = (inventory[effect.itemId] ?? 0) + effect.count;
      return;
    case "takeItem": {
      const held = inventory[effect.itemId] ?? 0;
      inventory[effect.itemId] = Math.max(0, held - effect.count);
      if (held < effect.count) return `Only ${held} of ${effect.count} "${effect.itemId}" to take`;
    }
  }
}
