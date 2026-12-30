import { useEffect } from "react";
import { QuestCanvas } from "./canvas/QuestCanvas";
import { EmptyState } from "./components/EmptyState";
import { Notice } from "./components/Notice";
import { SidePanel } from "./components/SidePanel";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { CharactersTab } from "./definitions/CharactersTab";
import { ItemsTab } from "./definitions/ItemsTab";
import { LocationsTab } from "./definitions/LocationsTab";
import { VariablesTab } from "./definitions/VariablesTab";
import { saveProject } from "./files";
import { useProject } from "./store/project";
import { useCurrentQuest, useUi } from "./store/ui";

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

function QuestView() {
  const quest = useCurrentQuest();
  if (!quest) return <EmptyState />;
  return <QuestCanvas key={quest.id} quest={quest} />;
}

export function App() {
  useShortcuts();
  const view = useUi((s) => s.view);
  return (
    <div className="app">
      <TopBar />
      <Sidebar />
      <main className="main">
        <Notice />
        {view === "quests" && <QuestView />}
        {view === "items" && <ItemsTab />}
        {view === "characters" && <CharactersTab />}
        {view === "variables" && <VariablesTab />}
        {view === "locations" && <LocationsTab />}
      </main>
      {view === "quests" && <SidePanel />}
    </div>
  );
}
