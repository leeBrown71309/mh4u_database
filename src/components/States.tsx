import { Trans } from "@lingui/react/macro";
import { WarningCircle, MagnifyingGlass } from "@phosphor-icons/react";
import { Component, type ErrorInfo, type ReactNode } from "react";

export function EmptyState({ title, hint }: { title: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-10 text-center">
      <MagnifyingGlass size={22} className="mb-2 text-faint" />
      <p className="text-sm font-medium text-muted">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-faint">{hint}</p>}
    </div>
  );
}

/** Placeholder rows shaped like the content they replace, so the page does not jump on load. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" className="animate-pulse">
      <div className="mb-6 flex items-center gap-4">
        <div className="size-20 rounded-xl bg-surface-2" />
        <div className="flex-1 space-y-2">
          <div className="h-7 w-1/2 rounded-md bg-surface-2" />
          <div className="h-4 w-1/4 rounded-md bg-surface-2" />
        </div>
      </div>
      <div className="space-y-2">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-11 rounded-lg bg-surface-2" style={{ opacity: 1 - index * 0.1 }} />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div role="alert" className="rounded-xl border border-bad/40 bg-bad/5 p-5">
      <div className="flex items-center gap-2 font-medium text-bad">
        <WarningCircle size={20} />
        <Trans>Something went wrong while loading this page.</Trans>
      </div>
      <p className="mt-2 font-mono text-xs text-muted">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="pressable mt-4 h-9 rounded-[10px] bg-accent px-4 text-sm font-medium text-accent-contrast"
        >
          <Trans>Try again</Trans>
        </button>
      )}
    </div>
  );
}

interface BoundaryProps {
  children: ReactNode;
  resetKey?: string;
}

/** Catches loading/rendering errors of one page so the navigation stays usable. */
export class ErrorBoundary extends Component<BoundaryProps, { error: unknown; resetKey?: string }> {
  state: { error: unknown; resetKey?: string } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  static getDerivedStateFromProps(props: BoundaryProps, state: { error: unknown; resetKey?: string }) {
    // Navigating to another page clears the error.
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey };
    return null;
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return <ErrorState error={this.state.error} onRetry={() => this.setState({ error: null })} />;
    }
    return this.props.children;
  }
}
