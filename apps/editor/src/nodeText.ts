import {
  type Condition,
  type ConditionGroup,
  DEFAULT_ROUTE,
  type Effect,
  type NodeType,
  type Project,
  type QuestNode,
} from "@questmaker/core";

export const NODE_LABELS: Record<NodeType, string> = {
  start: "Start",
  condition: "Condition",
  split: "Split",
  join: "Join",
  end: "End",
  dialogue: "Dialogue",
  choice: "Choice",
  objective: "Objective",
  action: "Action",
};

export interface NodeRow {
  text: string;
  /** The output that leaves from this row, for nodes with several. */
  output?: string;
}

type Named = "items" | "characters" | "locations" | "variables" | "quests";

function nameOf(project: Project, list: Named, id: string): string {
  const entry = (project[list] as { id: string; name: string }[]).find((e) => e.id === id);
  return entry ? entry.name || "(unnamed)" : "(missing)";
}

function formatValue(value: boolean | number | string): string {
  if (typeof value === "boolean") return value ? "yes" : "no";
  return typeof value === "number" ? String(value) : `"${value}"`;
}

function describeCondition(project: Project, condition: Condition): string {
  switch (condition.type) {
    case "variable": {
      const name = nameOf(project, "variables", condition.variableId);
      return `${name} ${condition.op} ${formatValue(condition.value)}`;
    }
    case "item":
      return `${nameOf(project, "items", condition.itemId)} ${condition.op} ${condition.count}`;
    case "quest":
      return `${nameOf(project, "quests", condition.questId)} is ${condition.status}`;
  }
}

function describeGroup(project: Project, group: ConditionGroup): string {
  if (group.conditions.length === 0) return "always";
  return group.conditions
    .map((c) => describeCondition(project, c))
    .join(group.match === "all" ? " and " : " or ");
}

function describeEffect(project: Project, effect: Effect): string {
  switch (effect.type) {
    case "setVariable":
      return `${nameOf(project, "variables", effect.variableId)} = ${formatValue(effect.value)}`;
    case "addToVariable": {
      const sign = effect.amount < 0 ? "-" : "+";
      const name = nameOf(project, "variables", effect.variableId);
      return `${name} ${sign} ${Math.abs(effect.amount)}`;
    }
    case "giveItem":
      return `Give ${effect.count} × ${nameOf(project, "items", effect.itemId)}`;
    case "takeItem":
      return `Take ${effect.count} × ${nameOf(project, "items", effect.itemId)}`;
  }
}

function describeTarget(project: Project, data: Extract<QuestNode, { type: "objective" }>["data"]) {
  switch (data.kind) {
    case "talk":
      return `Talk to ${nameOf(project, "characters", data.characterId)}`;
    case "collect":
      return `Collect ${data.count} × ${nameOf(project, "items", data.itemId)}`;
    case "reach":
      return `Reach ${nameOf(project, "locations", data.locationId)}`;
    case "defeat":
      return `Defeat ${data.count} × ${nameOf(project, "characters", data.characterId)}`;
    case "custom":
      return "Completed by the game";
  }
}

/** The lines shown in the body of a node. */
export function nodeRows(project: Project, node: QuestNode): NodeRow[] {
  switch (node.type) {
    case "start": {
      const { autoStart, requires } = node.data;
      const rows = [{ text: autoStart ? "Starts automatically" : "Started by the game" }];
      if (requires.conditions.length === 0) return rows;
      return [...rows, { text: `If ${describeGroup(project, requires)}` }];
    }
    case "condition":
      return [
        ...node.data.routes.map((r) => ({
          text: `If ${describeGroup(project, r.when)}`,
          output: r.id,
        })),
        { text: "Otherwise", output: DEFAULT_ROUTE },
      ];
    case "split":
      return [{ text: "Continue on every path" }];
    case "join":
      return [{ text: node.data.mode === "all" ? "Wait for all paths" : "First path to arrive" }];
    case "end":
      return [{ text: node.data.outcome === "completed" ? "Quest completed" : "Quest failed" }];
    case "dialogue": {
      const { speakerId, text } = node.data;
      const speaker = speakerId ? nameOf(project, "characters", speakerId) : "Narrator";
      return [{ text: speaker }, { text: text || "(no text)" }];
    }
    case "choice":
      return node.data.options.map((o) => ({
        text: `${o.text || "(no text)"}${o.when ? ` [${describeGroup(project, o.when)}]` : ""}`,
        output: o.id,
      }));
    case "objective":
      return [
        { text: node.data.title || "(no title)" },
        { text: describeTarget(project, node.data) },
      ];
    case "action":
      if (node.data.effects.length === 0) return [{ text: "(no effects)" }];
      return node.data.effects.map((e) => ({ text: describeEffect(project, e) }));
  }
}

/** A one-line description, for lists. */
export function describeNode(project: Project, node: QuestNode): string {
  const text = nodeRows(project, node)
    .map((row) => row.text)
    .join(", ");
  return `${NODE_LABELS[node.type]} (${text.length > 60 ? `${text.slice(0, 59)}…` : text})`;
}
