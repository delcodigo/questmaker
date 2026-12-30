import { useProject } from "../store/project";

export function TopBar() {
  const name = useProject((s) => s.project.name);
  const update = useProject((s) => s.update);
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
    </header>
  );
}
