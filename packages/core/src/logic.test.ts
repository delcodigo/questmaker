import { expect, it } from "vitest";
import { conditionSchema, effectSchema } from "./logic";

it("allows checking for zero items but not giving zero", () => {
  const none = { type: "item", itemId: "key", op: "==", count: 0 };
  expect(conditionSchema.safeParse(none).success).toBe(true);
  expect(effectSchema.safeParse({ type: "giveItem", itemId: "key", count: 0 }).success).toBe(false);
});
