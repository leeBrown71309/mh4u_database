import { Link } from "react-router";
import { Trans } from "@lingui/react/macro";
import { useSearch } from "@/features/search/SearchContext";

export function NotFound() {
  const { open } = useSearch();
  return (
    <div className="py-16">
      <p className="font-mono text-sm text-faint">404</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">
        <Trans>Nothing here</Trans>
      </h1>
      <p className="mt-2 max-w-md text-muted">
        <Trans>This link does not match any page or entry. Try the search instead.</Trans>
      </p>
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={open}
          className="pressable h-10 rounded-[10px] bg-accent px-4 text-sm font-medium text-accent-contrast"
        >
          <Trans>Search</Trans>
        </button>
        <Link to="/" className="pressable grid h-10 place-items-center rounded-[10px] border border-line px-4 text-sm">
          <Trans>Home</Trans>
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
