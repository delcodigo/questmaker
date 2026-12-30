import { SidePanel } from "./components/SidePanel";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";

export function App() {
  return (
    <div className="app">
      <TopBar />
      <Sidebar />
      <main className="main">
      </main>
      <SidePanel />
    </div>
  );
}
