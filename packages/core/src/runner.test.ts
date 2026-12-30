import { describe, expect, it } from "vitest";
import type { QuestNode } from "./graph";
import type { ConditionGroup } from "./logic";
import { createProject, type Project } from "./project";
import { sampleProject } from "./sample";
import { availableOptions, CommandError, type Command, dispatch, type LogEntry } from "./runner";
import { createState, type GameState } from "./state";

const always: ConditionGroup = { match: "all", conditions: [] };
const flagIs = (value: boolean): ConditionGroup => ({
  match: "all",
  conditions: [{ type: "variable", variableId: "flag", op: "==", value }],
});

type NodeSpec = QuestNode extends infer N
  ? N extends QuestNode
    ? Pick<N, "type" | "data">
    : never
  : never;

const start: NodeSpec = { type: "start", data: { autoStart: false, requires: always } };
const count: NodeSpec = {
  type: "action",
  data: { effects: [{ type: "addToVariable", variableId: "count", amount: 1 }] },
};
const end: NodeSpec = { type: "end", data: { outcome: "completed" } };
const line: NodeSpec = { type: "dialogue", data: { text: "Hi" } };
const task: NodeSpec = { type: "objective", data: { kind: "custom", title: "Task" } };

/** A one-quest project. Edges are "source>target" or "source:output>target". */
function graph(nodes: Record<string, NodeSpec>, edges: string[]): Project {
  return {
    ...createProject("Test"),
    variables: [
      { id: "flag", name: "Flag", type: "boolean", default: false },
      { id: "count", name: "Count", type: "number", default: 0 },
    ],
    quests: [
      {
        id: "q",
        name: "Quest",
        description: "",
        nodes: Object.entries(nodes).map(
          ([id, node]) => ({ id, position: { x: 0, y: 0 }, ...node }) as QuestNode,
        ),
        edges: edges.map((edge) => {
          const [from, target] = edge.split(">") as [string, string];
          const [source, sourceHandle = "out"] = from.split(":") as [string, string?];
          return { id: edge, source, sourceHandle, target };
        }),
      },
    ],
  };
}

class Game {
  state: GameState;
  log: LogEntry[] = [];

  constructor(readonly project: Project) {
    this.state = createState(project);
  }
  do(...commands: Command[]) {
    for (const command of commands) {
      const result = dispatch(this.project, this.state, command);
      this.state = result.state;
      this.log.push(...result.log);
    }
    return this;
  }
  quest(questId = "q") {
    return this.state.quests[questId]!;
  }
  at(questId = "q") {
    return this.quest(questId).tokens.map((t) => t.nodeId);
  }
  /** Addresses the token on a node. */
  on(nodeId: string, questId = "q") {
    return { questId, tokenId: this.quest(questId).tokens.find((t) => t.nodeId === nodeId)!.id };
  }
}

const begin: Command = { type: "startQuest", questId: "q" };
const step: Command = { type: "step" };
const run: Command = { type: "run" };

describe("stepping", () => {
  it("executes one node at a time until the quest ends", () => {
    const game = new Game(graph({ s: start, c: count, e: end }, ["s>c", "c>e"])).do(begin);
    expect(game.at()).toEqual(["s"]);
    game.do(step);
    expect(game.at()).toEqual(["c"]);
    expect(game.state.variables.count).toBe(0);
    game.do(step);
    expect(game.state.variables.count).toBe(1);
    game.do(step);
    expect(game.quest()).toMatchObject({
      status: "completed",
      tokens: [],
      visitedNodes: ["s", "c", "e"],
      visitedEdges: ["s>c", "c>e"],
    });
    expect(() => game.do(step)).toThrow(CommandError);
  });

  it("never modifies the state it is given", () => {
    const project = graph({ s: start, e: end }, ["s>e"]);
    const state = createState(project);
    dispatch(project, state, begin);
    expect(state).toEqual(createState(project));
  });

  it("takes the first route that passes, or the default", () => {
    const routes = (value: boolean): NodeSpec => ({
      type: "condition",
      data: {
        routes: [
          { id: "a", when: flagIs(value) },
          { id: "b", when: always },
        ],
      },
    });
    const edges = ["s>if", "if:a>a", "if:b>b", "if:default>d"];
    const ends = { a: end, b: end, d: end };
    const first = new Game(graph({ s: start, if: routes(false), ...ends }, edges));
    expect(first.do(begin, step, step).at()).toEqual(["a"]);
    const second = new Game(graph({ s: start, if: routes(true), ...ends }, edges));
    expect(second.do(begin, step, step).at()).toEqual(["b"]);
    const none: NodeSpec = { type: "condition", data: { routes: [] } };
    const fallback = new Game(graph({ s: start, if: none, ...ends }, edges));
    expect(fallback.do(begin, step, step).at()).toEqual(["d"]);
  });

  it("refuses to start a quest twice or without its requirements", () => {
    const game = new Game(graph({ s: start }, [])).do(begin);
    expect(() => game.do(begin)).toThrow(/already been started/);
    const locked: NodeSpec = { type: "start", data: { autoStart: false, requires: flagIs(true) } };
    expect(() => new Game(graph({ s: locked }, [])).do(begin)).toThrow(/not met/);
  });

  it("warns about dead ends", () => {
    const game = new Game(graph({ s: start }, [])).do(begin, step);
    expect(game.at()).toEqual([]);
    expect(game.log.at(-1)).toMatchObject({ level: "warning", nodeId: "s" });
  });
});

describe("dialogue", () => {
  it("waits for the player to continue", () => {
    const game = new Game(graph({ s: start, d: line, e: end }, ["s>d", "d>e"])).do(begin, step);
    expect(() => game.do(step)).toThrow(/waiting on the player/);
    game.do({ type: "continue", ...game.on("d") });
    expect(game.at()).toEqual(["e"]);
  });

  it("only allows choices whose conditions pass", () => {
    const choice: NodeSpec = {
      type: "choice",
      data: {
        options: [
          { id: "yes", text: "Yes", when: flagIs(true) },
          { id: "no", text: "No" },
        ],
      },
    };
    const edges = ["s>c", "c:yes>y", "c:no>n"];
    const project = graph({ s: start, c: choice, y: end, n: end }, edges);
    const game = new Game(project).do(begin, step);
    const node = project.quests[0]!.nodes.find((n) => n.type === "choice")!;
    expect(availableOptions(game.state, node).map((o) => o.id)).toEqual(["no"]);
    const at = game.on("c");
    expect(() => game.do({ type: "choose", ...at, optionId: "yes" })).toThrow(/not available/);
    expect(() => game.do({ type: "continue", ...at })).toThrow(CommandError);
    expect(game.do({ type: "choose", ...at, optionId: "no" }).at()).toEqual(["n"]);
  });
});

describe("objectives", () => {
  const objective = (data: Extract<NodeSpec, { type: "objective" }>["data"]) =>
    new Game(graph({ s: start, o: { type: "objective", data }, e: end }, ["s>o", "o>e"])).do(
      begin,
      step,
    );

  it("counts matching world events", () => {
    const game = objective({ kind: "defeat", title: "", characterId: "wolf", count: 2 });
    game.do({ type: "event", event: { type: "defeat", characterId: "wolf" } });
    game.do({ type: "event", event: { type: "defeat", characterId: "bear" } });
    game.do({ type: "event", event: { type: "talk", characterId: "wolf" } });
    expect(() => game.do(step)).toThrow(CommandError);
    game.do({ type: "event", event: { type: "defeat", characterId: "wolf" } }, step);
    expect(game.at()).toEqual(["e"]);
  });

  it("completes talk and reach objectives", () => {
    const talk = objective({ kind: "talk", title: "", characterId: "guard" });
    talk.do({ type: "event", event: { type: "talk", characterId: "guard" } }, step);
    expect(talk.at()).toEqual(["e"]);
    const reach = objective({ kind: "reach", title: "", locationId: "forest" });
    reach.do({ type: "event", event: { type: "reach", locationId: "forest" } }, step);
    expect(reach.at()).toEqual(["e"]);
  });

  it("counts items already held towards collecting", () => {
    const game = objective({ kind: "collect", title: "", itemId: "pelt", count: 3 });
    game.do({ type: "event", event: { type: "pickUp", itemId: "pelt", count: 2 } });
    expect(() => game.do(step)).toThrow(CommandError);
    game.do({ type: "event", event: { type: "pickUp", itemId: "pelt", count: 1 } }, step);
    expect(game.at()).toEqual(["e"]);
  });

  it("can be completed by hand", () => {
    const game = objective({ kind: "custom", title: "Solve the riddle" });
    game.do({ type: "completeObjective", ...game.on("o") }, step);
    expect(game.at()).toEqual(["e"]);
    expect(game.log.at(-1)!.message).toBe("Objective done: Solve the riddle");
  });
});

describe("parallel branches", () => {
  const branches = (mode: "all" | "any") => {
    const join: NodeSpec = { type: "join", data: { mode } };
    const split: NodeSpec = { type: "split", data: {} };
    const nodes = { s: start, x: split, a: task, b: task, j: join, c: count, z: task };
    const edges = ["s>x", "x>a", "x>b", "a>j", "b>j", "j>c", "c>z"];
    return new Game(graph(nodes, edges)).do(begin, step, step);
  };
  const finish = (game: Game, nodeId: string) =>
    game.do({ type: "completeObjective", ...game.on(nodeId) }, step);

  it("waits for every branch at an 'all' join", () => {
    const game = branches("all");
    expect(game.at()).toEqual(["a", "b"]);
    finish(game, "a");
    expect(game.at()).toEqual(["j", "b"]);
    expect(() => game.do(step)).toThrow(CommandError);
    finish(game, "b").do(step, step);
    expect(game.at()).toEqual(["z"]);
    expect(game.state.variables.count).toBe(1);
  });

  it("lets only the first branch through an 'any' join", () => {
    const game = branches("any");
    finish(game, "a").do(step, step);
    expect(game.at()).toEqual(["z", "b"]);
    finish(game, "b").do(step);
    expect(game.at()).toEqual(["z"]);
    expect(game.state.variables.count).toBe(1);
  });

  it("still absorbs late branches from inside a nested split", () => {
    const split: NodeSpec = { type: "split", data: {} };
    const join: NodeSpec = { type: "join", data: { mode: "any" } };
    const nodes = { s: start, x: split, y: split, a: task, b: task, d: task, j: join, z: task };
    const edges = ["s>x", "x>y", "x>d", "y>a", "y>b", "a>j", "b>j", "d>j", "j>z"];
    const game = new Game(graph(nodes, edges)).do(begin, step, step, step);
    for (const nodeId of ["a", "b", "d"]) finish(game, nodeId).do(step);
    expect(game.at()).toEqual(["z"]);
  });

  it("lets a loop pass an 'any' join again", () => {
    const join: NodeSpec = { type: "join", data: { mode: "any" } };
    const edges = ["s>j", "j>t", "t>j"];
    const game = new Game(graph({ s: start, j: join, t: task }, edges)).do(begin, step, step);
    for (let i = 0; i < 3; i++) {
      finish(game, "t").do(step);
      expect(game.at()).toEqual(["t"]);
    }
  });
});

describe("linked quests", () => {
  it("starts a quest automatically when another sets its flag", () => {
    const set: NodeSpec = {
      type: "action",
      data: { effects: [{ type: "setVariable", variableId: "flag", value: true }] },
    };
    const auto: NodeSpec = { type: "start", data: { autoStart: true, requires: flagIs(true) } };
    const project = graph({ s: start, set }, ["s>set"]);
    const other = graph({ s: auto, d: line }, ["s>d"]).quests[0]!;
    project.quests.push({ ...other, id: "other" });
    const game = new Game(project).do(begin, step);
    expect(() => new Game(project).do(step)).toThrow(CommandError);
    game.do(step);
    expect(game.quest("other").status).toBe("inactive");
    game.do(step);
    expect(game.at("other")).toEqual(["s"]);
  });
});

describe("running", () => {
  it("runs until the player must act", () => {
    const game = new Game(graph({ s: start, c: count, d: line }, ["s>c", "c>d"])).do(begin, run);
    expect(game.at()).toEqual(["d"]);
    expect(game.do(run).at()).toEqual(["d"]);
  });

  it("stops endless loops", () => {
    const game = new Game(graph({ s: start, c: count }, ["s>c", "c>c"])).do(begin, run);
    expect(game.log.at(-1)!.message).toMatch(/endless loop/);
  });

  it("plays the sample project from start to finish", () => {
    const game = new Game(sampleProject).do({ type: "startQuest", questId: "gate" }, run);
    game.do({ type: "continue", ...game.on("halt", "gate") }, run);
    game.do({ type: "choose", ...game.on("business", "gate"), optionId: "trade" });
    game.do({ type: "continue", ...game.on("comeIn", "gate") }, run);
    expect(game.quest("gate").status).toBe("completed");
    expect(game.at("hunt")).toEqual(["forest"]);

    game.do({ type: "event", event: { type: "reach", locationId: "forest" } }, run);
    game.do({ type: "event", event: { type: "pickUp", itemId: "pelt", count: 2 } }, run);
    expect(game.at("hunt")).toEqual(["defeat", "join"]);
    const defeat: Command = { type: "event", event: { type: "defeat", characterId: "wolf" } };
    game.do(defeat, defeat, run);
    expect(game.quest("hunt").status).toBe("completed");
    expect(game.state.inventory).toEqual({ pelt: 0, gold: 50 });
  });
});
