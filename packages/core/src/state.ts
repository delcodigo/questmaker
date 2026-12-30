import type { VariableValue } from "./definitions";
import type { QuestStatus } from "./logic";
import type { Project } from "./project";

/** Which way a token went when its path forked. */
export interface Branch {
  /** The id of the token that was split. */
  fork: number;
  edgeId: string;
}

/** An active position in a quest. Parallel branches each have their own token. */
export interface Token {
  id: number;
  nodeId: string;
  /** Matching world events seen while waiting on an objective. */
  progress: number;
  /** The edge the token arrived by; absent if it was placed on the node directly. */
  via?: string;
  /** Every fork on the way here that has not been merged by an "all" join. */
  branches: Branch[];
}

export interface QuestState {
  status: QuestStatus;
  tokens: Token[];
  visitedNodes: string[];
  visitedEdges: string[];
  /** The branches of the token that last passed each "any" join. */
  joinWinners: Record<string, Branch[]>;
}

/** Everything about a playthrough, as plain JSON. */
export interface GameState {
  variables: Record<string, VariableValue>;
  inventory: Record<string, number>;
  quests: Record<string, QuestState>;
  nextTokenId: number;
}

export function createQuestState(): QuestState {
  return { status: "inactive", tokens: [], visitedNodes: [], visitedEdges: [], joinWinners: {} };
}

export function createState(project: Project): GameState {
  return {
    variables: Object.fromEntries(project.variables.map((v) => [v.id, v.default])),
    inventory: {},
    quests: Object.fromEntries(project.quests.map((q) => [q.id, createQuestState()])),
    nextTokenId: 1,
  };
}
