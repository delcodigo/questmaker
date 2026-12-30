import { openSample } from "../files";
import { addQuest } from "../quests";

export function EmptyState() {
  return (
    <div className="empty-state">
      <h1>No quests yet</h1>
      <p>Start with an empty quest, or look around the sample project.</p>
      <div>
        <button className="primary" onClick={addQuest}>
          New quest
        </button>
        <button onClick={openSample}>Open sample project</button>
      </div>
    </div>
  );
}
