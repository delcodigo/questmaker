import type { NodeType, Quest } from "@questmaker/core";
import {
  Background,
  Controls,
  MiniMap,
  type NodeChangeset,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { useUi } from "../store/ui";
import { addNode, deleteFromQuest, moveNodes } from "./editQuestGraph";
import { type FlowNode, toFlowEdge, toFlowNode } from "./flow";
import { NodeMenu } from "./NodeMenu";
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

interface MenuState {
  /** Where the menu opens, relative to the canvas. */
  left: number;
  top: number;
  /** Where the new node goes, in screen coordinates. */
  target: { x: number; y: number };
}

function Canvas({ quest }: { quest: Quest }) {
  // React Flow owns the nodes while they are being dragged or selected. The quest
  // is only updated once a move ends, so each move is a single undo step.
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(quest.nodes.map(toFlowNode));
  const [edges, setEdges, onEdgesChange] = useEdgesState(quest.edges.map(toFlowEdge));
  const [menu, setMenu] = useState<MenuState>();
  const container = useRef<HTMLDivElement>(null);
  const selectNext = useRef<string>(undefined);
  const flow = useReactFlow<FlowNode>();
  const showAll = useFocusNode();

  useEffect(() => {
    const added = selectNext.current;
    selectNext.current = undefined;
    setNodes((current) => {
      const previous = new Map(current.map((n) => [n.id, n]));
      return quest.nodes.map((node) => {
        const merged = { ...previous.get(node.id), ...toFlowNode(node) };
        return added ? { ...merged, selected: node.id === added } : merged;
      });
    });
  }, [quest.nodes, setNodes]);

  useEffect(() => {
    setEdges((current) => {
      const previous = new Map(current.map((e) => [e.id, e]));
      return quest.edges.map((edge) => ({ ...previous.get(edge.id), ...toFlowEdge(edge) }));
    });
  }, [quest.edges, setEdges]);

  const handleNodesChange = useCallback(
    (changes: NodeChangeset<FlowNode>) => {
      onNodesChange(changes);
      const moved = changes
        .getByType("position")
        .flatMap(({ id, position, dragging }) => (position && !dragging ? [{ id, position }] : []));
      if (moved.length > 0) moveNodes(quest.id, moved);
    },
    [onNodesChange, quest.id],
  );

  const closeMenu = useCallback(() => setMenu(undefined), []);

  const openMenuAt = (x: number, y: number, target = { x, y }) => {
    const { left, top } = container.current!.getBoundingClientRect();
    setMenu({ left: x - left, top: y - top, target });
  };

  const add = (type: NodeType) => {
    if (!menu) return;
    selectNext.current = addNode(quest.id, type, flow.screenToFlowPosition(menu.target));
    closeMenu();
  };

  return (
    <div className="canvas" aria-label={quest.name} ref={container}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onDelete={(deleted) =>
          deleteFromQuest(
            quest.id,
            deleted.nodes.map((n) => n.id),
            deleted.edges.map((e) => e.id),
          )
        }
        onPaneClick={closeMenu}
        onNodeClick={closeMenu}
        onMoveStart={closeMenu}
        onPaneContextMenu={(event) => {
          event.preventDefault();
          openMenuAt(event.clientX, event.clientY);
        }}
        nodeTypes={nodeTypes}
        nodesConnectable={false}
        deleteKeyCode={["Delete", "Backspace"]}
        snapToGrid
        snapGrid={[20, 20]}
        fitView={showAll}
        fitViewOptions={{ maxZoom: 1 }}
        minZoom={0.1}
       
      >
        <Background gap={20} />
        <Controls showInteractive={false} />
        <MiniMap<FlowNode> pannable zoomable nodeClassName={(n) => `node-${n.data.node.type}`} />
        <Panel position="top-left">
          <button
            className="primary"
            aria-expanded={menu !== undefined}
            onClick={(event) => {
              if (menu) return closeMenu();
              const button = event.currentTarget.getBoundingClientRect();
              const area = container.current!.getBoundingClientRect();
              openMenuAt(button.left, button.bottom + 4, {
                x: area.left + area.width / 2,
                y: area.top + area.height / 2,
              });
            }}
          >
            Add node
          </button>
        </Panel>
      </ReactFlow>
      {menu && (
        <NodeMenu
          left={menu.left}
          top={menu.top}
          hasStart={quest.nodes.some((n) => n.type === "start")}
          onPick={add}
          onClose={closeMenu}
        />
      )}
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
