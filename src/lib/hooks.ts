import { useCallback, useEffect } from "react";
import { useParams, useSearchParams } from "react-router";
import type { EntityKind } from "@/data/schema";
import { pushRecent } from "./preferences";

/**
 * A filter value kept in the URL query string, so filtered lists survive reloads, back/forward
 * navigation and can be shared with friends as a link. The default value is never written.
 */
export function useUrlState<T extends string = string>(key: string, fallback: NoInfer<T>): [T, (next: T) => void] {
  const [params, setParams] = useSearchParams();
  const value = (params.get(key) ?? fallback) as T;
  const setValue = useCallback(
    (next: T) => {
      setParams(
        (previous) => {
          const updated = new URLSearchParams(previous);
          if (next === fallback || next === "") updated.delete(key);
          else updated.set(key, next);
          return updated;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [key, fallback, setParams],
  );
  return [value, setValue];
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
