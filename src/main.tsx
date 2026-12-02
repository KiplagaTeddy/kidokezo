import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { KidokezoApp } from "@/components/kidokezo/kidokezo-app";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <KidokezoApp />
  </StrictMode>,
);
