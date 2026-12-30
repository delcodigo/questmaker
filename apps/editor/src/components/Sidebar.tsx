import type { Quest } from "@questmaker/core";
import { useRef, useState } from "react";
import { addQuest, deleteQuest, renameQuest } from "../quests";
import { useProject } from "../store/project";
import { useCurrentQuest, useUi } from "../store/ui";

function RenameInput({ quest, onDone }: { quest: Quest; onDone: () => void }) {
  const cancelled = useRef(false);
  return (
    <input
      autoFocus
      aria-label="Quest name"
      defaultValue={quest.name}
      onFocus={(event) => event.target.select()}
      onKeyDown={(event) => {
        if (event.key === "Escape") cancelled.current = true;
        if (event.key === "Escape" || event.key === "Enter") event.currentTarget.blur();
      }}
      onBlur={(event) => {
        const name = event.target.value.trim();
        if (!cancelled.current && name) renameQuest(quest.id, name);
        onDone();
      }}
    />
  );
}

export function Sidebar() {
  const quests = useProject((s) => s.project.quests);
  const current = useCurrentQuest();
  const openQuest = useUi((s) => s.openQuest);
  const [renaming, setRenaming] = useState<string>();
  return (
    <aside className="sidebar">
      <header>
        <h2>Quests</h2>
        <button onClick={addQuest}>New quest</button>
      </header>
      <ul>
        {quests.map((quest) => (
          <li key={quest.id} className={quest === current ? "current" : undefined}>
            {renaming === quest.id ? (
              <RenameInput quest={quest} onDone={() => setRenaming(undefined)} />
            ) : (
              <>
                <button
                  className="quest"
                  aria-current={quest === current ? "true" : undefined}
                  onClick={() => openQuest(quest.id)}
                  onDoubleClick={() => setRenaming(quest.id)}
                >
                  {quest.name || "Untitled quest"}
                </button>
                <button
                  className="icon"
                  aria-label={`Rename ${quest.name}`}
                  title="Rename"
                  onClick={() => setRenaming(quest.id)}
                >
                  ✎
                </button>
                <button
                  className="icon"
                  aria-label={`Delete ${quest.name}`}
                  title="Delete"
                  onClick={() => deleteQuest(quest.id)}
                >
                  ✕
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}
