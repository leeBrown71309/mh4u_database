import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import type { EntityKind } from "@/data/schema";
import { pushRecent } from "./preferences";

/**
 * A filter value kept in the URL query string, so filtered lists survive reloads, back/forward
 * navigation and can be shared with friends as a link. The default value is never written.
 */
export function useUrlState<T extends string = string>(key: string, fallback: NoInfer<T>): [T, (next: T) => void] {
  const [params] = useSearchParams();
  const setUrlParams = useSetUrlParams();
  const value = (params.get(key) ?? fallback) as T;
  const setValue = useCallback(
    (next: T) => setUrlParams({ [key]: next === fallback ? null : next }),
    [key, fallback, setUrlParams],
  );
  return [value, setValue];
}

/**
 * Writes several query parameters in a single navigation; `null` or "" removes one.
 *
 * Calling two `useUrlState` setters in a row loses the first change: React Router builds each new
 * query string from the one of the last render, so the second call overwrites the first. Changes
 * that go together (a new hub and the reset of its star filter) must go through this function.
 */
export function useSetUrlParams(): (updates: Record<string, string | null>) => void {
  const [, setParams] = useSearchParams();
  return useCallback(
    (updates) => {
      setParams(
        (previous) => {
          const updated = new URLSearchParams(previous);
          for (const [key, next] of Object.entries(updates)) {
            if (next === null || next === "") updated.delete(key);
            else updated.set(key, next);
          }
          return updated;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setParams],
  );
}

type UrlUpdates = Record<string, string | null>;

export interface UrlOverlay {
  /** Value of the parameter, `null` while closed */
  value: string | null;
  open: (value: string) => void;
  /** Closes the overlay, then applies `updates` (the choice made in it) to the query string. */
  close: (updates?: UrlUpdates) => void;
}

/**
 * Full-screen layer (viewer, picker) opened through the URL (`?<param>=<value>`), so the phone's
 * back button or gesture closes it instead of leaving the page, as users expect in an installed app.
 */
export function useUrlOverlay(param: string): UrlOverlay {
  const [params, setParams] = useSearchParams();
  const setUrlParams = useSetUrlParams();
  const location = useLocation();
  const navigate = useNavigate();
  const value = params.get(param);
  // Updates chosen in the overlay wait until the back navigation that closes it has landed:
  // applied before, the back navigation would bring the old query string back.
  const pending = useRef<UrlUpdates | null>(null);

  useEffect(() => {
    if (value !== null || !pending.current) return;
    const updates = pending.current;
    pending.current = null;
    setUrlParams(updates);
  }, [value, setUrlParams]);

  const open = useCallback(
    (next: string) => {
      const updated = new URLSearchParams(params);
      updated.set(param, next);
      setParams(updated, { preventScrollReset: true, state: { overlayOpenedInApp: true } });
    },
    [param, params, setParams],
  );

  const close = useCallback(
    (updates?: UrlUpdates) => {
      // Opened from the page: going back removes the entry we added. Opened from a shared link:
      // there is no such entry, so drop the parameter instead of leaving the site.
      if ((location.state as { overlayOpenedInApp?: boolean } | null)?.overlayOpenedInApp) {
        pending.current = updates ?? null;
        navigate(-1);
      } else {
        setUrlParams({ ...updates, [param]: null });
      }
    },
    [location.state, navigate, param, setUrlParams],
  );

  return { value, open, close };
}

/** Numeric `:id` route parameter, or `null` when it is missing or not a number. */
export function useRouteId(): number | null {
  const { id } = useParams();
  const value = Number(id);
  return Number.isInteger(value) ? value : null;
}

/** Adds the entity to the "recently viewed" list shown on the home page and in search. */
export function useRecordVisit(kind: EntityKind, id: number): void {
  useEffect(() => {
    pushRecent({ k: kind, id });
  }, [kind, id]);
}

export function useDocumentTitle(title: string | undefined): void {
  useEffect(() => {
    document.title = title ? `${title} | MH4U Database` : "MH4U Database";
  }, [title]);
}
