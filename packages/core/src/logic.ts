import { z } from "zod";
import { idSchema, variableValueSchema } from "./definitions";

export const comparisonSchema = z.enum(["==", "!=", ">", ">=", "<", "<="]);
export const questStatusSchema = z.enum(["inactive", "active", "completed", "failed"]);

const countSchema = z.number().int().positive();

export const conditionSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("variable"),
    variableId: idSchema,
    op: comparisonSchema,
    value: variableValueSchema,
  }),
  z.strictObject({
    type: z.literal("item"),
    itemId: idSchema,
    op: comparisonSchema,
    count: z.number().int().nonnegative(),
  }),
  z.strictObject({ type: z.literal("quest"), questId: idSchema, status: questStatusSchema }),
]);

/** A group without conditions always passes. */
export const conditionGroupSchema = z.strictObject({
  match: z.enum(["all", "any"]),
  conditions: z.array(conditionSchema),
});

export const effectSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("setVariable"),
    variableId: idSchema,
    value: variableValueSchema,
  }),
  z.strictObject({ type: z.literal("addToVariable"), variableId: idSchema, amount: z.number() }),
  z.strictObject({ type: z.literal("giveItem"), itemId: idSchema, count: countSchema }),
  z.strictObject({ type: z.literal("takeItem"), itemId: idSchema, count: countSchema }),
]);

export type Comparison = z.infer<typeof comparisonSchema>;
export type QuestStatus = z.infer<typeof questStatusSchema>;
export type Condition = z.infer<typeof conditionSchema>;
export type ConditionGroup = z.infer<typeof conditionGroupSchema>;
export type Effect = z.infer<typeof effectSchema>;
