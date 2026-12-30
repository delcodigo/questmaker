import { checkConditions } from "./conditions";
import { applyEffect } from "./effects";
import { DEFAULT_ROUTE, type NodeOf, type NodeType, OUT } from "./graph";
import type { Project, Quest } from "./project";
import { createQuestState, type GameState, type QuestState, type Token } from "./state";

/** Available in every modern runtime, but not part of the ES library types. */
declare function structuredClone<T>(value: T): T;

export type Command =
  | { type: "startQuest"; questId: string }
  | { type: "continue"; questId: string; tokenId: number }
  | { type: "choose"; questId: string; tokenId: number; optionId: string }
  /** Executes a single node. */
  | { type: "step" };

export interface LogEntry {
  level: "info" | "warning";
  message: string;
  questId?: string;
  nodeId?: string;
}

export interface Result {
  state: GameState;
  log: LogEntry[];
}

/** Thrown when a command does not apply to the current state. */
export class CommandError extends Error {}

const findNode = (quest: Quest, nodeId: string) => quest.nodes.find((n) => n.id === nodeId);

/** Whether a token can move on without anything from the player. */
export function isReady(state: GameState, quest: Quest, token: Token): boolean {
  const node = findNode(quest, token.nodeId);
  if (!node) return true; // Executing it reports the missing node and drops the token.
  switch (node.type) {
    case "start":
    case "condition":
    case "action":
    case "end":
      return true;
    default:
      return false;
  }
}

export interface NextStep {
  questId: string;
  nodeId: string;
  tokenId: number;
}

/** What "step" would execute, or undefined if everything is waiting on the player. */
export function nextStep(project: Project, state: GameState): NextStep | undefined {
  for (const quest of project.quests) {
    const token = state.quests[quest.id]?.tokens.find((t) => isReady(state, quest, t));
    if (token) return { questId: quest.id, nodeId: token.nodeId, tokenId: token.id };
  }
  return undefined;
}

export function availableOptions(state: GameState, node: NodeOf<"choice">) {
  return node.data.options.filter((o) => !o.when || checkConditions(state, o.when));
}

/** Executes commands against a state it is free to modify. */
class Execution {
  readonly log: LogEntry[] = [];

  constructor(
    private readonly project: Project,
    readonly state: GameState,
  ) {}

  execute(command: Command) {
    switch (command.type) {
      case "startQuest":
        return this.startQuest(this.quest(command.questId));
      case "step": {
        const next = nextStep(this.project, this.state);
        if (!next) throw new CommandError("Everything is waiting on the player");
        return this.step(next);
      }
      case "continue": {
        const { quest, token } = this.waitingOn(command, "dialogue");
        return this.leave(quest, token, OUT);
      }
      case "choose": {
        const { quest, token, node } = this.waitingOn(command, "choice");
        if (!availableOptions(this.state, node).some((o) => o.id === command.optionId)) {
          throw new CommandError(`Option "${command.optionId}" is not available`);
        }
        return this.leave(quest, token, command.optionId);
      }
    }
  }

  private note(level: LogEntry["level"], message: string, quest?: Quest, nodeId?: string) {
    this.log.push({ level, message, questId: quest?.id, nodeId });
  }

  private quest(questId: string): Quest {
    const quest = this.project.quests.find((q) => q.id === questId);
    if (!quest) throw new CommandError(`Unknown quest "${questId}"`);
    return quest;
  }

  private questState(quest: Quest): QuestState {
    return (this.state.quests[quest.id] ??= createQuestState());
  }

  /** The given token and its node, which must be of the expected type. */
  private waitingOn<T extends NodeType>(at: { questId: string; tokenId: number }, type: T) {
    const quest = this.quest(at.questId);
    const token = this.questState(quest).tokens.find((t) => t.id === at.tokenId);
    const node = token && findNode(quest, token.nodeId);
    if (!token || node?.type !== type) {
      throw new CommandError(`Token ${at.tokenId} is not waiting on a ${type} node`);
    }
    return { quest, token, node: node as NodeOf<T> };
  }

  private startQuest(quest: Quest) {
    const start = quest.nodes.find((n) => n.type === "start");
    if (!start) throw new CommandError(`"${quest.name}" has no Start node`);
    if (this.questState(quest).status !== "inactive") {
      throw new CommandError(`"${quest.name}" has already been started`);
    }
    if (!checkConditions(this.state, start.data.requires)) {
      throw new CommandError(`The requirements of "${quest.name}" are not met`);
    }
    this.state.quests[quest.id] = {
      ...createQuestState(),
      status: "active",
      tokens: [{ id: this.state.nextTokenId++, nodeId: start.id }],
      visitedNodes: [start.id],
    };
    this.note("info", `Quest started: ${quest.name}`, quest, start.id);
  }

  private step(next: NextStep) {
    const quest = this.quest(next.questId);
    const questState = this.questState(quest);
    const token = questState.tokens.find((t) => t.id === next.tokenId)!;
    const node = findNode(quest, token.nodeId);
    if (!node) {
      this.note("warning", `Node "${token.nodeId}" no longer exists`, quest);
      return this.replace(quest, token, []);
    }
    switch (node.type) {
      case "condition": {
        const route = node.data.routes.find((r) => checkConditions(this.state, r.when));
        return this.leave(quest, token, route?.id ?? DEFAULT_ROUTE);
      }
      case "action":
        for (const effect of node.data.effects) {
          const warning = applyEffect(this.state, effect);
          if (warning) this.note("warning", warning, quest, node.id);
        }
        return this.leave(quest, token, OUT);
      case "end":
        questState.status = node.data.outcome;
        questState.tokens = [];
        return this.note("info", `Quest ${node.data.outcome}: ${quest.name}`, quest, node.id);
      default:
        return this.leave(quest, token, OUT);
    }
  }

  /** Moves the token along every edge from the output, one token per edge. */
  private leave(quest: Quest, token: Token, handle: string) {
    const questState = this.questState(quest);
    const edges = quest.edges.filter(
      (e) => e.source === token.nodeId && e.sourceHandle === handle,
    );
    if (edges.length === 0) {
      this.note("warning", "Dead end: this output is not connected", quest, token.nodeId);
    }
    for (const edge of edges) {
      if (!questState.visitedEdges.includes(edge.id)) questState.visitedEdges.push(edge.id);
      if (!questState.visitedNodes.includes(edge.target)) questState.visitedNodes.push(edge.target);
    }
    const moved = edges.map((edge) => ({
      id: this.state.nextTokenId++,
      nodeId: edge.target,
    }));
    this.replace(quest, token, moved);
  }

  private replace(quest: Quest, token: Token, replacements: Token[]) {
    const { tokens } = this.questState(quest);
    tokens.splice(tokens.indexOf(token), 1, ...replacements);
  }
}

/** Applies a command and returns the new state. The given state is never modified. */
export function dispatch(project: Project, state: GameState, command: Command): Result {
  const execution = new Execution(project, structuredClone(state));
  execution.execute(command);
  return { state: execution.state, log: execution.log };
}
