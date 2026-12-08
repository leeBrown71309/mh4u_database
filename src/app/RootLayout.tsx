import { Suspense, useEffect, useLayoutEffect, useState } from "react";
import { NavLink, Outlet, ScrollRestoration, useLocation, useNavigationType } from "react-router";
import { Trans, useLingui } from "@lingui/react/macro";
import { useLingui as useLinguiRuntime } from "@lingui/react";
import { MagnifyingGlass, SquaresFour, X } from "@phosphor-icons/react";
import { ErrorBoundary, PageSkeleton } from "@/components/States";
import { SearchPalette } from "@/features/search/SearchPalette";
import { InstallPopup } from "@/features/install/InstallPrompt";
import { useSearch } from "@/features/search/SearchContext";
import { HOME, MOBILE_TABS, NAV_GROUPS, SETTINGS, type NavItem } from "./navigation";
import { LanguageSwitch } from "./LanguageSwitch";

function SidebarLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const { i18n } = useLinguiRuntime();
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.to === "/"}
      onClick={onNavigate}
      className={({ isActive }) =>
        `pressable flex h-9 items-center gap-3 rounded-lg px-3 text-sm ${
          isActive ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-surface-2 hover:text-fg"
        }`
      }
    >
      <Icon size={18} />
      {i18n._(item.label)}
    </NavLink>
  );
}

function SearchButton({ compact = false }: { compact?: boolean }) {
  const { open } = useSearch();
  const { t } = useLingui();
  if (compact) {
    return (
      <button
        type="button"
        onClick={open}
        aria-label={t`Search`}
        className="pressable grid size-10 place-items-center rounded-lg text-fg hover:bg-surface-2"
      >
        <MagnifyingGlass size={22} />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={open}
      className="pressable flex h-10 w-full items-center gap-2.5 rounded-[10px] border border-line bg-surface px-3 text-sm text-faint hover:border-faint"
    >
      <MagnifyingGlass size={18} />
      <span className="flex-1 text-left">
        <Trans>Search</Trans>
      </span>
      <kbd className="rounded border border-line px-1.5 font-mono text-[11px]">Ctrl K</kbd>
    </button>
  );
}

function NavGroups({ onNavigate }: { onNavigate?: () => void }) {
  const { i18n } = useLinguiRuntime();
  return (
    <>
      {NAV_GROUPS.map((group) => (
        <div key={group.label.id} className="mt-5">
          <p className="mb-1 px-3 text-xs font-medium text-faint">{i18n._(group.label)}</p>
          {group.items.map((item) => (
            <SidebarLink key={item.to} item={item} onNavigate={onNavigate} />
          ))}
        </div>
      ))}
    </>
  );
}

function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
      <div className="flex h-16 items-center px-5">
        <span className="text-[15px] font-semibold tracking-tight">MH4U Database</span>
      </div>
      <div className="px-3">
        <SearchButton />
      </div>
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <div className="mt-4">
          <SidebarLink item={HOME} />
        </div>
        <NavGroups />
      </nav>
      <div className="flex items-center gap-2 border-t border-line px-3 py-3">
        <div className="flex-1">
          <SidebarLink item={SETTINGS} />
        </div>
        <LanguageSwitch />
      </div>
    </aside>
  );
}

/** Bottom sheet listing every section on phones. Slides from the bottom, the direction it is dismissed to. */
function MoreSheet({ onClose }: { onClose: () => void }) {
  const { t } = useLingui();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t`All sections`}>
      <div
        className="absolute inset-0 bg-black/40 transition-opacity duration-200"
        style={{ opacity: shown ? 1 : 0 }}
        onClick={onClose}
        aria-hidden
      />
      <div
        className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl border-t border-line bg-surface px-3 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))]"
        style={{
          transform: shown ? "translateY(0)" : "translateY(100%)",
          transition: "transform 260ms var(--ease-drawer)",
        }}
      >
        <div className="flex items-center justify-between px-3 py-2">
          <span className="font-semibold">
            <Trans>All sections</Trans>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t`Close`}
            className="pressable grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2"
          >
            <X size={20} />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-4">
          <NavGroups onNavigate={onClose} />
        </div>
        <div className="mt-5 flex items-center gap-2 border-t border-line pt-3">
          <div className="flex-1">
            <SidebarLink item={SETTINGS} onNavigate={onClose} />
          </div>
          <LanguageSwitch />
        </div>
      </div>
    </div>
  );
}

function MobileChrome() {
  const { i18n } = useLinguiRuntime();
  const { t } = useLingui();
  const [moreOpen, setMoreOpen] = useState(false);
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-bg/90 px-4 backdrop-blur lg:hidden">
        <NavLink to="/" className="flex-1 text-[15px] font-semibold tracking-tight">
          MH4U Database
        </NavLink>
        <SearchButton compact />
      </header>
      <nav
        aria-label={t`Main`}
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        {MOBILE_TABS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `pressable flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive ? "text-accent" : "text-muted"}`
              }
            >
              <Icon size={22} />
              {i18n._(item.label)}
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="pressable flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] text-muted"
        >
          <SquaresFour size={22} />
          <Trans>More</Trans>
        </button>
      </nav>
      {moreOpen && <MoreSheet onClose={() => setMoreOpen(false)} />}
    </>
  );
}

/**
 * Opening another page starts at its top. React Router's own reset does not happen when the next
 * page suspends while its data loads, so it is done here explicitly. Back/forward (POP) is left
 * to <ScrollRestoration>, which restores the previous position, and a filter change on the same
 * page (only the query string changes) keeps the position.
 */
function useScrollToTopOnPageChange() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  useLayoutEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
    // Only a new pathname is a new page.
  }, [pathname]);
}

export function RootLayout() {
  const location = useLocation();
  useScrollToTopOnPageChange();
  return (
    <>
      <a
        href="#main"
        className="sr-only z-40 rounded-lg bg-accent px-3 py-2 text-accent-contrast focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        <Trans>Skip to content</Trans>
      </a>
      <Sidebar />
      <MobileChrome />
      <main id="main" className="px-4 pt-[4.5rem] pb-24 sm:px-6 lg:ml-64 lg:px-10 lg:pt-8 lg:pb-16">
        <div className="mx-auto max-w-5xl">
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
      <SearchPalette />
      <InstallPopup />
      <ScrollRestoration />
    </>
  );
}
