import { OUT, type QuestEdge, type QuestNode } from "./graph";
import type { ConditionGroup } from "./logic";
import { FORMAT_VERSION, type Project } from "./project";

const always: ConditionGroup = { match: "all", conditions: [] };
const at = (column: number, row: number) => ({ x: column * 300, y: row * 200 });
const link = (source: string, target: string, sourceHandle = OUT): QuestEdge => ({
  id: `${source}-${sourceHandle}-${target}`,
  source,
  sourceHandle,
  target,
});

const gateNodes: QuestNode[] = [
  { id: "start", type: "start", position: at(0, 1), data: { autoStart: false, requires: always } },
  {
    id: "met",
    type: "condition",
    position: at(1, 1),
    data: {
      routes: [
        {
          id: "firstTime",
          when: {
            match: "all",
            conditions: [{ type: "variable", variableId: "metGuard", op: "==", value: false }],
          },
        },
      ],
    },
  },
  {
    id: "halt",
    type: "dialogue",
    position: at(2, 0),
    data: { speakerId: "guard", text: "Halt! State your business." },
  },
  {
    id: "remember",
    type: "action",
    position: at(3, 0),
    data: { effects: [{ type: "setVariable", variableId: "metGuard", value: true }] },
  },
  {
    id: "business",
    type: "choice",
    position: at(4, 0),
    data: {
      options: [
        { id: "trade", text: "I'm here to trade." },
        {
          id: "king",
          text: "I'm here to see the king.",
          when: {
            match: "all",
            conditions: [{ type: "item", itemId: "pass", op: ">=", count: 1 }],
          },
        },
        { id: "rude", text: "None of your business." },
      ],
    },
  },
  {
    id: "comeIn",
    type: "dialogue",
    position: at(5, 0),
    data: { speakerId: "guard", text: "Come in, then. The market is straight ahead." },
  },
  {
    id: "getLost",
    type: "dialogue",
    position: at(5, 1),
    data: { speakerId: "guard", text: "Are you asking for a kick? Get lost!" },
  },
  {
    id: "welcome",
    type: "dialogue",
    position: at(2, 2),
    data: { speakerId: "guard", text: "Welcome back." },
  },
  {
    id: "enter",
    type: "action",
    position: at(6, 0),
    data: { effects: [{ type: "setVariable", variableId: "enteredCity", value: true }] },
  },
  { id: "done", type: "end", position: at(7, 0), data: { outcome: "completed" } },
  { id: "failed", type: "end", position: at(6, 1), data: { outcome: "failed" } },
];

const huntNodes: QuestNode[] = [
  {
    id: "start",
    type: "start",
    position: at(0, 1),
    data: {
      autoStart: true,
      requires: {
        match: "all",
        conditions: [{ type: "variable", variableId: "enteredCity", op: "==", value: true }],
      },
    },
  },
  {
    id: "forest",
    type: "objective",
    position: at(1, 1),
    data: { kind: "reach", title: "Go to the forest", locationId: "forest" },
  },
  { id: "split", type: "split", position: at(2, 1), data: {} },
  {
    id: "defeat",
    type: "objective",
    position: at(3, 0),
    data: { kind: "defeat", title: "Defeat 2 wolves", characterId: "wolf", count: 2 },
  },
  {
    id: "collect",
    type: "objective",
    position: at(3, 2),
    data: { kind: "collect", title: "Collect 2 pelts", itemId: "pelt", count: 2 },
  },
  { id: "join", type: "join", position: at(4, 1), data: { mode: "all" } },
  {
    id: "reward",
    type: "action",
    position: at(5, 1),
    data: {
      effects: [
        { type: "takeItem", itemId: "pelt", count: 2 },
        { type: "giveItem", itemId: "gold", count: 50 },
      ],
    },
  },
  { id: "done", type: "end", position: at(6, 1), data: { outcome: "completed" } },
];

/** Two quests linked by a flag: getting past the guard unlocks the wolf hunt. */
export const sampleProject: Project = {
  formatVersion: FORMAT_VERSION,
  name: "Sample project",
  items: [
    {
      id: "pass",
      name: "Royal Pass",
      description: "Opens the way to the king.",
      keyItem: true,
      stackable: false,
    },
    { id: "pelt", name: "Wolf Pelt", description: "", keyItem: false, stackable: true },
    { id: "gold", name: "Gold", description: "", keyItem: false, stackable: true },
  ],
  characters: [
    { id: "guard", name: "Guard", color: "#4f8fd9" },
    { id: "wolf", name: "Wolf", color: "#9a9a9a" },
  ],
  locations: [{ id: "forest", name: "Forest", description: "North of the city." }],
  variables: [
    { id: "metGuard", name: "Has met guard", type: "boolean", default: false },
    { id: "enteredCity", name: "Entered city", type: "boolean", default: false },
  ],
  quests: [
    {
      id: "gate",
      name: "Talk to Guard",
      description: "Get past the guard at the city gate.",
      nodes: gateNodes,
      edges: [
        link("start", "met"),
        link("met", "halt", "firstTime"),
        link("met", "welcome", "default"),
        link("halt", "remember"),
        link("remember", "business"),
        link("business", "comeIn", "trade"),
        link("business", "comeIn", "king"),
        link("business", "getLost", "rude"),
        link("comeIn", "enter"),
        link("welcome", "enter"),
        link("enter", "done"),
        link("getLost", "failed"),
      ],
    },
    {
      id: "hunt",
      name: "Wolf Hunt",
      description: "Unlocked by entering the city.",
      nodes: huntNodes,
      edges: [
        link("start", "forest"),
        link("forest", "split"),
        link("split", "defeat"),
        link("split", "collect"),
        link("defeat", "join"),
        link("collect", "join"),
        link("join", "reward"),
        link("reward", "done"),
      ],
    },
  ],
};
