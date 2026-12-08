import { useEffect, useRef, useState, type ReactNode } from "react";
import { Trans, useLingui } from "@lingui/react/macro";
import { CheckCircle, CloudArrowDown, Monitor, Moon, Sun } from "@phosphor-icons/react";
import { loadDataset, useDataset } from "@/data/store";
import { Segmented } from "@/components/Controls";
import { LanguageSwitch } from "@/app/LanguageSwitch";
import { clearRecent, getThemeChoice, setThemeChoice, usePreferencesVersion, type ThemeChoice } from "@/lib/preferences";
import { useDocumentTitle } from "@/lib/hooks";
import { formatNumber } from "@/lib/format";
import { countCachedImages, downloadAllImages, type DownloadProgress } from "./offline-images";
import { useInstallMode } from "@/features/install/install-state";
import { InstallButton, IosInstallSteps } from "@/features/install/InstallPrompt";

function SettingRow({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-line py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="max-w-md">
        <p className="font-medium">{title}</p>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function ThemeSetting() {
  const { t } = useLingui();
  usePreferencesVersion();
  const icon = (Icon: typeof Sun, text: string) => (
    <>
      <Icon size={16} />
      {text}
    </>
  );
  return (
    <SettingRow title={t`Theme`}>
      <Segmented<ThemeChoice>
        label={t`Theme`}
        value={getThemeChoice()}
        onChange={setThemeChoice}
        options={[
          { value: "system", label: icon(Monitor, t`System`) },
          { value: "light", label: icon(Sun, t`Light`) },
          { value: "dark", label: icon(Moon, t`Dark`) },
        ]}
      />
    </SettingRow>
  );
}

/** Always reachable from the settings, for users who dismissed the welcome popup. */
function InstallSetting() {
  const { t } = useLingui();
  const mode = useInstallMode();
  const descriptions = {
    installed: t`The app is installed on this device.`,
    prompt: t`Add the app to your home screen or desktop: it opens full screen and works offline.`,
    ios: t`On iPhone and iPad, install it from Safari's Share menu.`,
    unavailable: t`This browser does not offer installation. Use Chrome or Edge, or Safari on iPhone and iPad.`,
  };
  return (
    <SettingRow title={t`Install the app`} description={descriptions[mode]}>
      {mode === "prompt" && <InstallButton className="sm:min-w-40" />}
      {mode === "ios" && <IosInstallSteps />}
      {mode === "installed" && (
        <span className="flex items-center gap-1.5 text-sm font-medium text-good">
          <CheckCircle size={18} weight="fill" />
          {t`Installed`}
        </span>
      )}
    </SettingRow>
  );
}

function OfflineImagesSetting() {
  const { t, i18n } = useLingui();
  const [cached, setCached] = useState<number | null>(null);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    void countCachedImages().then(setCached);
    return () => abort.current?.abort();
  }, []);

  const start = async () => {
    setError(null);
    setRunning(true);
    abort.current = new AbortController();
    try {
      const paths = await loadDataset("images");
      const result = await downloadAllImages(paths, setProgress, abort.current.signal);
      setProgress(result);
      setCached(await countCachedImages());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setRunning(false);
    }
  };

  const percent = progress ? Math.round(((progress.done + progress.failed) / progress.total) * 100) : 0;
  return (
    <SettingRow
      title={t`Offline images`}
      description={
        <>
          <Trans>
            Data is always available offline. Icons are saved as you browse; download them all (about 3 MB) to
            see every icon without a connection.
          </Trans>
          {cached !== null && (
            <span className="mt-1 block text-xs text-faint">
              {t`${formatNumber(cached, i18n.locale)} icons saved on this device`}
            </span>
          )}
        </>
      }
    >
      <div className="flex flex-col items-stretch gap-2 sm:min-w-56">
        <button
          type="button"
          onClick={start}
          disabled={running}
          className="pressable flex h-10 items-center justify-center gap-2 rounded-[10px] bg-accent px-4 text-sm font-medium whitespace-nowrap text-accent-contrast disabled:opacity-60"
        >
          <CloudArrowDown size={18} />
          {running ? t`Downloading ${percent}%` : t`Download all icons`}
        </button>
        {progress && (
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden>
            <div className="h-full bg-accent transition-[width] duration-150" style={{ width: `${percent}%` }} />
          </div>
        )}
        {progress && !running && progress.failed > 0 && (
          <p className="text-xs text-bad">{t`${progress.failed} icons failed. Check your connection and try again.`}</p>
        )}
        {error && <p className="text-xs text-bad">{error}</p>}
      </div>
    </SettingRow>
  );
}

function Credits() {
  const { t } = useLingui();
  const meta = useDataset("meta");
  const link = (href: string, label: string) => (
    <a href={href} target="_blank" rel="noreferrer" className="text-fg underline decoration-line underline-offset-4 hover:text-accent">
      {label}
    </a>
  );
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-base font-semibold">{t`About and credits`}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-muted">
        <p>
          <Trans>
            Unofficial fan project, free and non-commercial. Monster Hunter, its names, icons and maps are the property
            of CAPCOM CO., LTD.
          </Trans>
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            {link(meta.source.url, "MonsterHunter4UDatabase")} (DavianCorp / Gathering Hall Studios, MIT).{" "}
            <Trans>Game data and icons.</Trans>{" "}
            <span className="font-mono text-xs text-faint">{meta.source.commit.slice(0, 7)}</span>
          </li>
          <li>
            {link("https://github.com/CrimsonNynja/monster-hunter-DB", "monster-hunter-DB")} (CrimsonNynja, MIT).{" "}
            <Trans>Monster species, notes and danger.</Trans>
          </li>
          <li>
            {link("https://kiranico.com/en/mh4u", "Kiranico")}. <Trans>French quest names and objectives.</Trans>
          </li>
          <li>
            {link("https://vercel.com/font", "Geist")} (SIL Open Font License),{" "}
            {link("https://phosphoricons.com/", "Phosphor Icons")} (MIT).
          </li>
        </ul>
      </div>
    </section>
  );
}

export default function SettingsPage() {
  const { t } = useLingui();
  useDocumentTitle(t`Settings`);
  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold tracking-tight md:text-3xl">{t`Settings`}</h1>
      <SettingRow title={t`Language`} description={t`Game names follow the official French and English versions.`}>
        <LanguageSwitch />
      </SettingRow>
      <ThemeSetting />
      <InstallSetting />
      <OfflineImagesSetting />
      <SettingRow title={t`Recently viewed`}>
        <button
          type="button"
          onClick={clearRecent}
          className="pressable h-9 rounded-[10px] border border-line px-4 text-sm hover:border-faint"
        >
          {t`Clear history`}
        </button>
      </SettingRow>
      <Credits />
    </div>
  );
}
