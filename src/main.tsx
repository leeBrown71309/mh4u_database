import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { i18n } from "@lingui/core";
import { I18nProvider } from "@lingui/react";
import { activateLocale, detectLocale } from "@/i18n/i18n";
import { applyTheme, getThemeChoice } from "@/lib/preferences";
import { SearchProvider } from "@/features/search/SearchContext";
import { router } from "@/app/router";
import { listenForInstallPrompt } from "@/features/install/install-state";
import "./index.css";

async function start() {
  listenForInstallPrompt();
  applyTheme(getThemeChoice());
  // Follow the OS theme live while the user has not picked one explicitly.
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (getThemeChoice() === "system") applyTheme("system");
  });

  try {
    await activateLocale(detectLocale());
  } catch (error) {
    // A missing catalog must not block the app: English source strings are still readable.
    console.error("Could not load the translations, falling back to English.", error);
    i18n.loadAndActivate({ locale: "en", messages: {} });
  }

  const root = document.getElementById("root");
  if (!root) throw new Error("Missing #root element in index.html");
  createRoot(root).render(
    <StrictMode>
      <I18nProvider i18n={i18n}>
        <SearchProvider>
          <RouterProvider router={router} />
        </SearchProvider>
      </I18nProvider>
    </StrictMode>,
  );
}

void start();
