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

/** Indexes of entries whose id was already used earlier in the list. */
function duplicates(list: { id: string }[]): number[] {
  const seen = new Set<string>();
  return list.flatMap(({ id }, i) => {
    if (seen.has(id)) return [i];
    seen.add(id);
    return [];
  });
}

export const questSchema = z
  .strictObject({
    id: idSchema,
    name: z.string(),
    description: z.string(),
    nodes: z.array(nodeSchema),
    edges: z.array(edgeSchema),
  })
  .superRefine((quest, ctx) => {
    for (const key of ["nodes", "edges"] as const) {
      for (const i of duplicates(quest[key])) {
        ctx.addIssue({ code: "custom", message: "Duplicate id", path: [key, i, "id"] });
      }
    }
    const nodeIds = new Set(quest.nodes.map((n) => n.id));
    quest.edges.forEach((edge, i) => {
      for (const end of ["source", "target"] as const) {
        if (!nodeIds.has(edge[end])) {
          ctx.addIssue({
            code: "custom",
            message: `Unknown node "${edge[end]}"`,
            path: ["edges", i, end],
          });
        }
      }
    });
  });

/**
 * Enforces structure only, so unfinished work can still be saved. Design problems
 * such as unreachable nodes or references to deleted items are not errors here.
 */
export const projectSchema = z
  .strictObject({
    formatVersion: z.literal(FORMAT_VERSION),
    name: z.string(),
    items: z.array(itemSchema),
    characters: z.array(characterSchema),
    locations: z.array(locationSchema),
    variables: z.array(variableSchema),
    quests: z.array(questSchema),
  })
  .superRefine((project, ctx) => {
    for (const key of ["items", "characters", "locations", "variables", "quests"] as const) {
      for (const i of duplicates(project[key])) {
        ctx.addIssue({ code: "custom", message: "Duplicate id", path: [key, i, "id"] });
      }
    }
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

/** Thrown with a readable message when text is not a usable project. */
export class ProjectFormatError extends Error {}

export function parseProject(text: string): Project {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ProjectFormatError("This is not a valid JSON file.");
  }
  const version = (json as { formatVersion?: unknown } | null)?.formatVersion;
  if (typeof version !== "number") {
    throw new ProjectFormatError("This is not a Questmaker project.");
  }
  if (version !== FORMAT_VERSION) {
    throw new ProjectFormatError(`Project format ${version} is not supported.`);
  }
  const result = projectSchema.safeParse(json);
  if (!result.success) {
    throw new ProjectFormatError(`This project is damaged:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export function serializeProject(project: Project): string {
  return `${JSON.stringify(projectSchema.parse(project), null, 2)}\n`;
}
