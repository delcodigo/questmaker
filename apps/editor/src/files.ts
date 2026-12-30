import {
  createProject,
  parseProject,
  ProjectFormatError,
  sampleProject,
  serializeProject,
} from "@questmaker/core";
import { isUnsaved, useProject } from "./store/project";
import { useUi } from "./store/ui";

export function fileName(projectName: string): string {
  const slug = projectName
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "project"}.quest.json`;
}

export function saveProject() {
  const { project, markSaved } = useProject.getState();
  const url = URL.createObjectURL(
    new Blob([serializeProject(project)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName(project.name);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  markSaved();
}

function confirmReplace(): boolean {
  return (
    !isUnsaved(useProject.getState()) ||
    window.confirm("This project has changes that are not in a saved file. Replace it anyway?")
  );
}

export function newProject() {
  if (confirmReplace()) useProject.getState().load(createProject("Untitled project"));
}

export function openSample() {
  if (confirmReplace()) useProject.getState().load(sampleProject);
}

export async function openFile(file: File) {
  const { setNotice } = useUi.getState();
  try {
    const project = parseProject(await file.text());
    if (!confirmReplace()) return;
    useProject.getState().load(project);
    setNotice(undefined);
  } catch (error) {
    const reason = error instanceof ProjectFormatError ? error.message : "It could not be read.";
    setNotice(`Could not open ${file.name}. ${reason}`);
  }
}
