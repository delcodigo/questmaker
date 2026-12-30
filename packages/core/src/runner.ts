import { checkConditions } from "./conditions";
import { applyEffect } from "./effects";
import { DEFAULT_ROUTE, type NodeOf, type NodeType, OUT } from "./graph";
import type { Project, Quest } from "./project";
import {
  type Branch,
  createQuestState,
  type GameState,
  type QuestState,
  type Token,
} from "./state";

/** Available in every modern runtime, but not part of the ES library types. */
declare function structuredClone<T>(value: T): T;

/** Something that happens in the game world while quests are running. */
export type WorldEvent =
  | { type: "talk"; characterId: string }
  | { type: "reach"; locationId: string }
  | { type: "defeat"; characterId: string }
  | { type: "pickUp"; itemId: string; count: number };

export type Command =
  | { type: "startQuest"; questId: string }
  | { type: "continue"; questId: string; tokenId: number }
  | { type: "choose"; questId: string; tokenId: number; optionId: string }
  | { type: "event"; event: WorldEvent }
  /** Completes an objective by hand. The only way to finish a custom one. */
  | { type: "completeObjective"; questId: string; tokenId: number }
  /** Steps until everything is waiting on the player. */
  | { type: "run" }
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

const MAX_RUN_STEPS = 1000;

const findNode = (quest: Quest, nodeId: string) => quest.nodes.find((n) => n.id === nodeId);

const incomingEdges = (quest: Quest, nodeId: string) =>
  quest.edges.filter((e) => e.target === nodeId);

const isSameBranch = (a: Branch, b: Branch) => a.fork === b.fork && a.edgeId === b.edgeId;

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
    case "objective": {
      const target = "count" in node.data ? node.data.count : 1;
      if (token.progress >= target) return true;
      return node.data.kind === "collect" && (state.inventory[node.data.itemId] ?? 0) >= target;
    }
    case "split":
      return true;
    case "join": {
      if (node.data.mode === "any" || token.via === undefined) return true;
      const waiting = (state.quests[quest.id]?.tokens ?? []).filter((t) => t.nodeId === node.id);
      return incomingEdges(quest, node.id).every((e) => waiting.some((t) => t.via === e.id));
    }
    default:
      return false;
  }
}

export interface NextStep {
  questId: string;
  nodeId: string;
  /** Absent when the step is to start the quest automatically. */
  tokenId?: number;
}

/** What "step" would execute, or undefined if everything is waiting on the player. */
export function nextStep(project: Project, state: GameState): NextStep | undefined {
  for (const quest of project.quests) {
    const token = state.quests[quest.id]?.tokens.find((t) => isReady(state, quest, t));
    if (token) return { questId: quest.id, nodeId: token.nodeId, tokenId: token.id };
  }
  for (const quest of project.quests) {
    if ((state.quests[quest.id]?.status ?? "inactive") !== "inactive") continue;
    const start = quest.nodes.find((n) => n.type === "start");
    if (start?.data.autoStart && checkConditions(state, start.data.requires)) {
      return { questId: quest.id, nodeId: start.id };
    }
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
      case "run":
        return this.run();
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
      case "event":
        return this.worldEvent(command.event);
      case "completeObjective": {
        const { token, node } = this.waitingOn(command, "objective");
        token.progress = "count" in node.data ? node.data.count : 1;
        return;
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
      tokens: [{ id: this.state.nextTokenId++, nodeId: start.id, progress: 0, branches: [] }],
      visitedNodes: [start.id],
    };
    this.note("info", `Quest started: ${quest.name}`, quest, start.id);
  }

  private run() {
    for (let i = 0; i < MAX_RUN_STEPS; i++) {
      const next = nextStep(this.project, this.state);
      if (!next) return;
      this.step(next);
    }
    if (nextStep(this.project, this.state)) {
      this.note("warning", `Stopped after ${MAX_RUN_STEPS} steps: possible endless loop`);
    }
  }

  private step(next: NextStep) {
    const quest = this.quest(next.questId);
    if (next.tokenId === undefined) return this.startQuest(quest);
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
      case "objective":
        this.note("info", `Objective done: ${node.data.title}`, quest, node.id);
        return this.leave(quest, token, OUT);
      case "join":
        return node.data.mode === "all"
          ? this.joinAll(quest, token)
          : this.joinAny(quest, token);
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
      progress: 0,
      via: edge.id,
      branches:
        edges.length > 1
          ? [...token.branches, { fork: token.id, edgeId: edge.id }]
          : token.branches,
    }));
    this.replace(quest, token, moved);
  }

  private replace(quest: Quest, token: Token, replacements: Token[]) {
    const { tokens } = this.questState(quest);
    tokens.splice(tokens.indexOf(token), 1, ...replacements);
  }

  /** Merges one token from each incoming edge into a single one. */
  private joinAll(quest: Quest, token: Token) {
    const { tokens } = this.questState(quest);
    let { branches } = token;
    if (token.via !== undefined) {
      for (const edge of incomingEdges(quest, token.nodeId)) {
        if (edge.id === token.via) continue;
        const other = tokens.find((t) => t.nodeId === token.nodeId && t.via === edge.id);
        if (!other) continue;
        branches = branches.filter((b) => other.branches.some((o) => isSameBranch(b, o)));
        this.replace(quest, other, []);
      }
    }
    token.branches = branches;
    this.leave(quest, token, OUT);
  }

  /** Lets the first parallel branch through and absorbs the ones that arrive later. */
  private joinAny(quest: Quest, token: Token) {
    const { joinWinners } = this.questState(quest);
    const winner = joinWinners[token.nodeId] ?? [];
    // A token that took another way at the same fork is late. One that descends
    // from the winner has looped back, so it may pass again.
    const isLate = token.branches.some((b) =>
      winner.some((w) => w.fork === b.fork && !isSameBranch(w, b)),
    );
    if (isLate) return this.replace(quest, token, []);
    joinWinners[token.nodeId] = token.branches;
    this.leave(quest, token, OUT);
  }

  /** Only objectives that are active when the event happens count it. */
  private worldEvent(event: WorldEvent) {
    if (event.type === "pickUp") {
      const { inventory } = this.state;
      inventory[event.itemId] = (inventory[event.itemId] ?? 0) + event.count;
      return;
    }
    for (const quest of this.project.quests) {
      for (const token of this.questState(quest).tokens) {
        const node = findNode(quest, token.nodeId);
        if (node?.type !== "objective") continue;
        const { data } = node;
        const matches =
          event.type === "reach"
            ? data.kind === "reach" && data.locationId === event.locationId
            : data.kind === event.type && data.characterId === event.characterId;
        if (matches) token.progress++;
      }
    }
  }
}

/** Applies a command and returns the new state. The given state is never modified. */
export function dispatch(project: Project, state: GameState, command: Command): Result {
  const execution = new Execution(project, structuredClone(state));
  execution.execute(command);
  return { state: execution.state, log: execution.log };
}
