import type { Quest } from "@questmaker/core";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useEffect, useMemo, useState } from "react";
import { useUi } from "../store/ui";
import { type FlowNode, toFlowEdge, toFlowNode } from "./flow";
import { QuestNodeView } from "./QuestNodeView";

const nodeTypes = { quest: QuestNodeView };

/**
 * Brings the node that was asked for elsewhere into view. Returns whether the
 * canvas should show the whole quest at first, which would compete with that.
 */
function useFocusNode(): boolean {
  const focusNodeId = useUi((s) => s.focusNodeId);
  const [showAll] = useState(focusNodeId === undefined);
  const clearFocus = useUi((s) => s.clearFocus);
  const ready = useNodesInitialized();
  const flow = useReactFlow<FlowNode>();
  useEffect(() => {
    if (!ready || !focusNodeId) return;
    const node = flow.getNode(focusNodeId);
    if (node) {
      const { width = 0, height = 0 } = node.measured ?? {};
      void flow.setCenter(node.position.x + width / 2, node.position.y + height / 2, { zoom: 1 });
    }
    clearFocus();
  }, [ready, focusNodeId, clearFocus, flow]);
  return showAll;
}

function Canvas({ quest }: { quest: Quest }) {
  const nodes = useMemo(() => quest.nodes.map(toFlowNode), [quest.nodes]);
  const edges = useMemo(() => quest.edges.map(toFlowEdge), [quest.edges]);
  const showAll = useFocusNode();
  return (
    <div className="canvas" aria-label={quest.name}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        deleteKeyCode={null}
        fitView={showAll}
        fitViewOptions={{ maxZoom: 1 }}
        minZoom={0.1}
       
      >
        <Background gap={20} />
        <Controls showInteractive={false} />
        <MiniMap<FlowNode> pannable zoomable nodeClassName={(n) => `node-${n.data.node.type}`} />
      </ReactFlow>
    </div>
  );
}

export function QuestCanvas({ quest }: { quest: Quest }) {
  return (
    <ReactFlowProvider>
      <Canvas quest={quest} />
    </ReactFlowProvider>
  );
}
