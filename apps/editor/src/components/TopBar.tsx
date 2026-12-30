import { useRef } from "react";
import { newProject, openFile, saveProject } from "../files";
import { isUnsaved, useProject } from "../store/project";
import { useUi, VIEWS } from "../store/ui";

export function TopBar() {
  const name = useProject((s) => s.project.name);
  const update = useProject((s) => s.update);
  const canUndo = useProject((s) => s.past.length > 0);
  const canRedo = useProject((s) => s.future.length > 0);
  const { undo, redo } = useProject.getState();
  const unsaved = useProject(isUnsaved);
  const fileInput = useRef<HTMLInputElement>(null);
  const view = useUi((s) => s.view);
  const setView = useUi((s) => s.setView);
  return (
    <header className="topbar">
      <strong className="brand">Questmaker</strong>
      <input
        className="project-name"
        aria-label="Project name"
        value={name}
        onChange={(event) => {
          const { value } = event.target;
          update((project) => {
            project.name = value;
          }, "project.name");
        }}
      />
      {unsaved && (
        <span className="unsaved" title="There are changes that are not in a saved file">
          Unsaved
        </span>
      )}
      <button onClick={newProject}>New</button>
      <button onClick={() => fileInput.current?.click()}>Open</button>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ""; // Lets the same file be opened again.
          if (file) void openFile(file);
        }}
      />
      <button onClick={saveProject}>Save</button>
      <button onClick={undo} disabled={!canUndo}>
        Undo
      </button>
      <button onClick={redo} disabled={!canRedo}>
        Redo
      </button>
      <nav className="tabs">
        {VIEWS.map(({ id, label }) => (
          <button key={id} aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>
            {label}
          </button>
        ))}
      </nav>
    </header>
  );
}
