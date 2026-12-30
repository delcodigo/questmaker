import type { Quest } from "@questmaker/core";
import { Background, Controls, MiniMap, ReactFlow, ReactFlowProvider } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

function Canvas({ quest }: { quest: Quest }) {
  return (
    <div className="canvas" aria-label={quest.name}>
      <ReactFlow nodes={[]} edges={[]} minZoom={0.1}>
        <Background gap={20} />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable />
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
