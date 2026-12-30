import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { restoreAutosave, startAutosave } from "./autosave";
import "./styles.css";

restoreAutosave(localStorage);
startAutosave(localStorage);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
