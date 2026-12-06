import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Portal } from "@/components/tv/Portal";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Portal />
  </StrictMode>,
);
