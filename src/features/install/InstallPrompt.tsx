import { useEffect, useState } from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import { DownloadSimple, Export, PlusSquare, X } from "@phosphor-icons/react";
import { isInstallSnoozed, promptInstall, snoozeInstall, useInstallMode } from "./install-state";

/** Delay before the popup appears: the user first sees the page they came for. */
const POPUP_DELAY_MS = 2500;

/** iPhone/iPad steps: Safari has no install dialog, only "Add to Home Screen" in the Share menu. */
export function IosInstallSteps() {
  return (
    <ol className="space-y-1.5 text-sm text-muted">
      <li className="flex items-center gap-2">
        <span className="tabular w-4 font-mono text-xs text-faint">1</span>
        <span>
          <Trans>
            Tap <Export size={16} className="inline align-text-bottom text-accent" /> Share in Safari
          </Trans>
        </span>
      </li>
      <li className="flex items-center gap-2">
        <span className="tabular w-4 font-mono text-xs text-faint">2</span>
        <span>
          <Trans>
            Choose <PlusSquare size={16} className="inline align-text-bottom text-accent" /> Add to Home Screen
          </Trans>
        </span>
      </li>
    </ol>
  );
}

/** Opens the install dialog; reports a refusal or failure as "not installed" without blocking anything. */
export function InstallButton({ className = "", onDone }: { className?: string; onDone?: (installed: boolean) => void }) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        const installed = await promptInstall();
        setPending(false);
        onDone?.(installed);
      }}
      className={`pressable flex h-10 items-center justify-center gap-2 rounded-[10px] bg-accent px-4 text-sm font-medium whitespace-nowrap text-accent-contrast disabled:opacity-60 ${className}`}
    >
      <DownloadSimple size={18} />
      <Trans>Install</Trans>
    </button>
  );
}

/**
 * Invitation to install the app, shown once per visit after a short delay. "Later" hides it for a
 * week; the settings page keeps the option available at any time.
 */
export function InstallPopup() {
  const { t } = useLingui();
  const mode = useInstallMode();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if ((mode !== "prompt" && mode !== "ios") || isInstallSnoozed()) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), POPUP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [mode]);

  if (!visible) return null;

  const later = () => {
    snoozeInstall();
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-labelledby="install-title"
      className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-pop)] transition-[opacity,transform] duration-250 ease-[var(--ease-out)] starting:translate-y-4 starting:opacity-0 sm:left-auto sm:w-96 lg:right-6 lg:bottom-6"
    >
      <div className="flex items-start gap-3">
        <img src={`${import.meta.env.BASE_URL}pwa-192.png`} alt="" className="size-12 shrink-0 rounded-xl bg-surface-2" />
        <div className="min-w-0 flex-1">
          <p id="install-title" className="font-semibold">
            <Trans>Install MH4U Database</Trans>
          </p>
          <p className="mt-0.5 text-sm text-muted">
            <Trans>Open it from your home screen, full screen, even without a connection.</Trans>
          </p>
        </div>
        <button
          type="button"
          onClick={later}
          aria-label={t`Close`}
          className="pressable -mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-lg text-faint hover:bg-surface-2 hover:text-fg"
        >
          <X size={18} />
        </button>
      </div>

      {mode === "ios" ? (
        <div className="mt-3 border-t border-line pt-3">
          <IosInstallSteps />
          <button
            type="button"
            onClick={later}
            className="pressable mt-3 h-10 w-full rounded-[10px] border border-line text-sm font-medium hover:border-faint"
          >
            <Trans>Got it</Trans>
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={later}
            className="pressable h-10 rounded-[10px] border border-line text-sm font-medium hover:border-faint"
          >
            <Trans>Later</Trans>
          </button>
          <InstallButton onDone={(installed) => (installed ? setVisible(false) : later())} />
        </div>
      )}
    </div>
  );
}
