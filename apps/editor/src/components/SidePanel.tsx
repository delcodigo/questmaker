import { editQuest } from "../quests";
import { useCurrentQuest } from "../store/ui";

export function SidePanel() {
  const quest = useCurrentQuest();
  return (
    <aside className="side-panel">
      <h2>Quest</h2>
      {quest ? (
        <>
          <label>
            Name
            <input
              value={quest.name}
              onChange={(event) => editQuest(quest.id, "name", event.target.value)}
            />
          </label>
          <label>
            Description
            <textarea
              rows={5}
              value={quest.description}
              onChange={(event) => editQuest(quest.id, "description", event.target.value)}
            />
          </label>
        </>
      ) : (
        <p className="muted">No quest is open.</p>
      )}
    </aside>
  );
}
