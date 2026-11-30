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

// /poster adalah halaman statis di public/poster/. Kalau SPA sempat termuat di
// alamat itu (dev server atau cache service worker lama), arahkan ke file statisnya.
const isPosterRoute = /^\/poster\/?$/i.test(window.location.pathname);
if (isPosterRoute) window.location.replace("/poster/index.html");

if (!isPosterRoute) createRoot(document.getElementById("root")!).render(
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