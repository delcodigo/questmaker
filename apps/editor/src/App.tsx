import { useEffect } from "react";
import { Notice } from "./components/Notice";
import { SidePanel } from "./components/SidePanel";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { saveProject } from "./files";
import { useProject } from "./store/project";

function useShortcuts() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      const { undo, redo } = useProject.getState();
      if (key === "z") event.shiftKey ? redo() : undo();
      else if (key === "y") redo();
      else if (key === "s") saveProject();
      else return;
      // Also replaces the browser's own undo, which conflicts with controlled inputs.
      event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}

export function App() {
  useShortcuts();
  return (
    <div className="app">
      <TopBar />
      <Sidebar />
      <main className="main">
        <Notice />
      </main>
      <SidePanel />
    </div>
  );
}
