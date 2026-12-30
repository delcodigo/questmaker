import { OUT, outputHandles } from "@questmaker/core";
import { Handle, type NodeProps, Position } from "@xyflow/react";
import { memo } from "react";
import { NODE_LABELS, nodeRows } from "../nodeText";
import { useProject } from "../store/project";
import type { FlowNode } from "./flow";

export const QuestNodeView = memo(function QuestNodeView({ data: { node } }: NodeProps<FlowNode>) {
  const project = useProject((s) => s.project);
  return (
    <div className={`quest-node node-${node.type}`}>
      <header>
        {node.type !== "start" && <Handle type="target" position={Position.Left} />}
        {NODE_LABELS[node.type]}
        {outputHandles(node).includes(OUT) && (
          <Handle type="source" position={Position.Right} id={OUT} />
        )}
      </header>
      {nodeRows(project, node).map((row, i) => (
        <div className="row" key={row.output ?? i}>
          <span title={row.text}>{row.text}</span>
          {row.output && <Handle type="source" position={Position.Right} id={row.output} />}
        </div>
      ))}
    </div>
  );
});
