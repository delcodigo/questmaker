import { z } from "zod";

export const idSchema = z.string().min(1);

export const itemSchema = z.strictObject({
  id: idSchema,
  name: z.string(),
  description: z.string(),
  /** Asset path or URL for the game to resolve. */
  icon: z.string().optional(),
  keyItem: z.boolean(),
  stackable: z.boolean(),
});

/** Anyone a quest refers to: people who speak as well as enemies to defeat. */
export const characterSchema = z.strictObject({
  id: idSchema,
  name: z.string(),
  /** Asset path or URL for the game to resolve. */
  portrait: z.string().optional(),
  color: z.string(),
});

export const locationSchema = z.strictObject({
  id: idSchema,
  name: z.string(),
  description: z.string(),
});

const variableBase = { id: idSchema, name: z.string() };

export const variableSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...variableBase, type: z.literal("boolean"), default: z.boolean() }),
  z.strictObject({ ...variableBase, type: z.literal("number"), default: z.number() }),
  z.strictObject({ ...variableBase, type: z.literal("text"), default: z.string() }),
]);

export const variableValueSchema = z.union([z.boolean(), z.number(), z.string()]);

export type Item = z.infer<typeof itemSchema>;
export type Character = z.infer<typeof characterSchema>;
export type Location = z.infer<typeof locationSchema>;
export type Variable = z.infer<typeof variableSchema>;
export type VariableType = Variable["type"];
export type VariableValue = z.infer<typeof variableValueSchema>;
