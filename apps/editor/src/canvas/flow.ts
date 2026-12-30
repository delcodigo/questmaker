import type { QuestEdge, QuestNode } from "@questmaker/core";
import type { Edge, Node } from "@xyflow/react";

export type FlowNode = Node<{ node: QuestNode }, "quest">;

export const toFlowNode = (node: QuestNode): FlowNode => ({
  id: node.id,
  type: "quest",
  position: node.position,
  data: { node },
});

export const toFlowEdge = ({ id, source, sourceHandle, target }: QuestEdge): Edge => ({
  id,
  source,
  sourceHandle,
  target,
});
