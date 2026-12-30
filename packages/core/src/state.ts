import type { VariableValue } from "./definitions";
import type { QuestStatus } from "./logic";
import type { Project } from "./project";

/** An active position in a quest. Parallel branches each have their own token. */
export interface Token {
  id: number;
  nodeId: string;
  /** Matching world events seen while waiting on an objective. */
  progress: number;
}

export interface QuestState {
  status: QuestStatus;
  tokens: Token[];
  visitedNodes: string[];
  visitedEdges: string[];
}

/** Everything about a playthrough, as plain JSON. */
export interface GameState {
  variables: Record<string, VariableValue>;
  inventory: Record<string, number>;
  quests: Record<string, QuestState>;
  nextTokenId: number;
}

export function createQuestState(): QuestState {
  return { status: "inactive", tokens: [], visitedNodes: [], visitedEdges: [] };
}

export function createState(project: Project): GameState {
  return {
    variables: Object.fromEntries(project.variables.map((v) => [v.id, v.default])),
    inventory: {},
    quests: Object.fromEntries(project.quests.map((q) => [q.id, createQuestState()])),
    nextTokenId: 1,
  };
}
