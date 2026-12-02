import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { KidokezoApp } from "@/components/kidokezo/kidokezo-app";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <KidokezoApp />
  </StrictMode>,
);

// Offline support: production builds only, so it never caches the dev server.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // The app works without it; reopening offline just won't be available.
    });
  });
}