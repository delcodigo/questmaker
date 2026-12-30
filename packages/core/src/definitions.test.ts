import { expect, it } from "vitest";
import { variableSchema } from "./definitions";

it("requires a variable's default to match its type", () => {
  const variable = { id: "v", name: "Met guard", type: "boolean" };
  expect(variableSchema.safeParse({ ...variable, default: false }).success).toBe(true);
  expect(variableSchema.safeParse({ ...variable, default: 0 }).success).toBe(false);
});
