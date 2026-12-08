import { useRouteError } from "react-router";
import { Trans } from "@lingui/react/macro";
import { WarningCircle } from "@phosphor-icons/react";

/**
 * Last-resort screen when the layout itself or a page's code cannot load (typically a new version
 * deployed while an old tab was open, or the first visit of a page while offline).
 */
export function RouteError() {
  const error = useRouteError();
  console.error(error);
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div className="grid min-h-dvh place-items-center bg-bg p-6 text-fg">
      <div className="max-w-md rounded-xl border border-line bg-surface p-6">
        <div className="flex items-center gap-2 font-semibold text-bad">
          <WarningCircle size={22} />
          <Trans>This page could not be loaded</Trans>
        </div>
        <p className="mt-2 text-sm text-muted">
          <Trans>Check your connection, then reload. If the app was just updated, reloading fetches the new version.</Trans>
        </p>
        <p className="mt-3 font-mono text-xs break-words text-faint">{message}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="pressable mt-5 h-9 rounded-[10px] bg-accent px-4 text-sm font-medium text-accent-contrast"
        >
          <Trans>Reload</Trans>
        </button>
      </div>
    </div>
  );
}
