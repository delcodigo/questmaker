import { useProject } from "../store/project";

export function TopBar() {
  const name = useProject((s) => s.project.name);
  const update = useProject((s) => s.update);
  const canUndo = useProject((s) => s.past.length > 0);
  const canRedo = useProject((s) => s.future.length > 0);
  const { undo, redo } = useProject.getState();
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
      <button onClick={undo} disabled={!canUndo}>
        Undo
      </button>
      <button onClick={redo} disabled={!canRedo}>
        Redo
      </button>
    </header>
  );
}
