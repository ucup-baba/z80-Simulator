import { createRoot } from "react-dom/client";
import { ThemeProvider } from "./z80/presentation/ThemeContext";
import { FeatureToggleProvider } from "./z80/presentation/FeatureToggleContext";
import { ToastProvider } from "./z80/presentation/ToastContext";
import App from "./app/App.tsx";
import { SidangTasPage } from "./z80/presentation/SidangTasPage";
import "./styles/index.css";
import "./firebase";

function isSidangTasRoute(): boolean {
  const path = window.location.pathname.replace(/\/+$/, "").toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return (
    path === "/sidangtas" ||
    params.has("sidangtas") ||
    params.has("sidangTas")
  );
}

createRoot(document.getElementById("root")!).render(
  isSidangTasRoute() ? (
    <SidangTasPage />
  ) : (
    <ThemeProvider>
      <FeatureToggleProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </FeatureToggleProvider>
    </ThemeProvider>
  )
);