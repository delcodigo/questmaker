import { z } from "zod";
import { idSchema } from "./definitions";
import { conditionGroupSchema, effectSchema } from "./logic";

const countSchema = z.number().int().positive();
const title = z.string();

export const objectiveSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("talk"), title, characterId: idSchema }),
  z.strictObject({ kind: z.literal("collect"), title, itemId: idSchema, count: countSchema }),
  z.strictObject({ kind: z.literal("reach"), title, locationId: idSchema }),
  z.strictObject({ kind: z.literal("defeat"), title, characterId: idSchema, count: countSchema }),
  z.strictObject({ kind: z.literal("custom"), title }),
]);

const nodeBase = {
  id: idSchema,
  position: z.strictObject({ x: z.number(), y: z.number() }),
};

export const nodeSchema = z.discriminatedUnion("type", [
  z.strictObject({
    ...nodeBase,
    type: z.literal("start"),
    /** With autoStart, the quest begins as soon as `requires` passes. */
    data: z.strictObject({ autoStart: z.boolean(), requires: conditionGroupSchema }),
  }),
  z.strictObject({
    ...nodeBase,
    type: z.literal("condition"),
    /** The first route that passes is taken, otherwise the default one. */
    data: z.strictObject({
      routes: z.array(z.strictObject({ id: idSchema, when: conditionGroupSchema })),
    }),
  }),
  z.strictObject({ ...nodeBase, type: z.literal("split"), data: z.strictObject({}) }),
  z.strictObject({
    ...nodeBase,
    type: z.literal("join"),
    data: z.strictObject({ mode: z.enum(["all", "any"]) }),
  }),
  z.strictObject({
    ...nodeBase,
    type: z.literal("end"),
    data: z.strictObject({ outcome: z.enum(["completed", "failed"]) }),
  }),
  z.strictObject({
    ...nodeBase,
    type: z.literal("dialogue"),
    data: z.strictObject({ speakerId: idSchema.optional(), text: z.string() }),
  }),
  z.strictObject({
    ...nodeBase,
    type: z.literal("choice"),
    data: z.strictObject({
      options: z.array(
        z.strictObject({ id: idSchema, text: z.string(), when: conditionGroupSchema.optional() }),
      ),
    }),
  }),
  z.strictObject({ ...nodeBase, type: z.literal("objective"), data: objectiveSchema }),
  z.strictObject({
    ...nodeBase,
    type: z.literal("action"),
    data: z.strictObject({ effects: z.array(effectSchema) }),
  }),
]);

export const edgeSchema = z.strictObject({
  id: idSchema,
  source: idSchema,
  sourceHandle: idSchema,
  target: idSchema,
});

export type Objective = z.infer<typeof objectiveSchema>;
export type QuestNode = z.infer<typeof nodeSchema>;
export type NodeType = QuestNode["type"];
export type NodeOf<T extends NodeType> = Extract<QuestNode, { type: T }>;
export type QuestEdge = z.infer<typeof edgeSchema>;

export const OUT = "out";
export const DEFAULT_ROUTE = "default";

/** The outputs an edge can leave from, in display order. */
export function outputHandles(node: QuestNode): string[] {
  switch (node.type) {
    case "end":
      return [];
    case "condition":
      return [...node.data.routes.map((r) => r.id), DEFAULT_ROUTE];
    case "choice":
      return node.data.options.map((o) => o.id);
    default:
      return [OUT];
  }
}
