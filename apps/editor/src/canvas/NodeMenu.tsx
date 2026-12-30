import type { NodeType } from "@questmaker/core";
import { useEffect } from "react";
import { NODE_LABELS } from "../nodeText";

const GROUPS: { title: string; types: NodeType[] }[] = [
  { title: "Dialogue", types: ["dialogue", "choice"] },
  { title: "Quest", types: ["objective", "action"] },
  { title: "Flow", types: ["start", "condition", "split", "join", "end"] },
];

interface Props {
  left: number;
  top: number;
  /** A quest has a single Start node. */
  hasStart: boolean;
  onPick(type: NodeType): void;
  onClose(): void;
}

export function NodeMenu({ left, top, hasStart, onPick, onClose }: Props) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);
  return (
    <div
      className="node-menu"
      // Keeps the menu inside the canvas when opened near an edge.
      style={{
        left: `max(0px, min(${left}px, 100% - 11rem))`,
        top: `max(0px, min(${top}px, 100% - 25rem))`,
      }}
    >
      {GROUPS.map(({ title, types }) => (
        <section key={title}>
          <h3>{title}</h3>
          {types.map((type) => (
            <button
              key={type}
              disabled={type === "start" && hasStart}
              onClick={() => onPick(type)}
            >
              {NODE_LABELS[type]}
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}
