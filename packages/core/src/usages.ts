import type { QuestNode } from "./graph";
import type { ConditionGroup } from "./logic";
import type { Project } from "./project";

export type DefinitionList = "items" | "characters" | "locations" | "variables" | "quests";

/** A node that refers to a definition. */
export interface Usage {
  questId: string;
  nodeId: string;
}

type Reference = [list: DefinitionList, id: string];

function conditionReferences(group: ConditionGroup): Reference[] {
  return group.conditions.map((c) => {
    if (c.type === "variable") return ["variables", c.variableId];
    if (c.type === "item") return ["items", c.itemId];
    return ["quests", c.questId];
  });
}

function nodeReferences(node: QuestNode): Reference[] {
  switch (node.type) {
    case "start":
      return conditionReferences(node.data.requires);
    case "condition":
      return node.data.routes.flatMap((r) => conditionReferences(r.when));
    case "choice":
      return node.data.options.flatMap((o) => (o.when ? conditionReferences(o.when) : []));
    case "dialogue":
      return node.data.speakerId ? [["characters", node.data.speakerId]] : [];
    case "action":
      return node.data.effects.map((e) =>
        "variableId" in e ? ["variables", e.variableId] : ["items", e.itemId],
      );
    case "objective":
      if ("characterId" in node.data) return [["characters", node.data.characterId]];
      if ("itemId" in node.data) return [["items", node.data.itemId]];
      if ("locationId" in node.data) return [["locations", node.data.locationId]];
      return [];
    default:
      return [];
  }
}

/** Every node, in any quest, that refers to the given definition. */
export function findUsages(project: Project, list: DefinitionList, id: string): Usage[] {
  return project.quests.flatMap((quest) =>
    quest.nodes
      .filter((node) => nodeReferences(node).some((r) => r[0] === list && r[1] === id))
      .map((node) => ({ questId: quest.id, nodeId: node.id })),
  );
}
