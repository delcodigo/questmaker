import { z } from "zod";
import {
  characterSchema,
  idSchema,
  itemSchema,
  locationSchema,
  variableSchema,
} from "./definitions";
import { edgeSchema, nodeSchema } from "./graph";

/** Increase whenever saved files stop being compatible. */
export const FORMAT_VERSION = 1;

export const questSchema = z.strictObject({
  id: idSchema,
  name: z.string(),
  description: z.string(),
  nodes: z.array(nodeSchema),
  edges: z.array(edgeSchema),
});

export const projectSchema = z.strictObject({
  formatVersion: z.literal(FORMAT_VERSION),
  name: z.string(),
  items: z.array(itemSchema),
  characters: z.array(characterSchema),
  locations: z.array(locationSchema),
  variables: z.array(variableSchema),
  quests: z.array(questSchema),
});

export type Quest = z.infer<typeof questSchema>;
export type Project = z.infer<typeof projectSchema>;

export function createProject(name: string): Project {
  return {
    formatVersion: FORMAT_VERSION,
    name,
    items: [],
    characters: [],
    locations: [],
    variables: [],
    quests: [],
  };
}
