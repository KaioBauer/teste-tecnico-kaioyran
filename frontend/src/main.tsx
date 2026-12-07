import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// O design system vem antes das telas, para os estilos de cada tela poderem sobrescrevê-lo
import "./index.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
