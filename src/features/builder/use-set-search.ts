import { useCallback, useEffect, useRef, useState } from "react";
import type { SearchInput, SearchOutcome } from "./set-search";
import type { WorkerMessage } from "./set-search.worker";

export type SearchState =
  | { status: "idle" }
  | { status: "running"; done: number; found: number }
  | { status: "done"; outcome: SearchOutcome }
  | { status: "error"; message: string };

/**
 * Starts the search in a web worker, one at a time: a new search or leaving the page stops the
 * previous one at once, so no forgotten search keeps a phone's processor busy.
 */
export function useSetSearch(): { state: SearchState; start: (input: SearchInput) => void; cancel: () => void } {
  const [state, setState] = useState<SearchState>({ status: "idle" });
  const workerRef = useRef<Worker | null>(null);

  const stopWorker = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  useEffect(() => stopWorker, [stopWorker]);

  const start = useCallback(
    (input: SearchInput) => {
      stopWorker();
      const worker = new Worker(new URL("./set-search.worker.ts", import.meta.url), { type: "module" });
      workerRef.current = worker;
      setState({ status: "running", done: 0, found: 0 });
      worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
        const message = event.data;
        if (message.type === "progress") {
          setState({ status: "running", done: message.done, found: message.found });
          return;
        }
        stopWorker();
        if (message.type === "done") {
          setState({ status: "done", outcome: message.outcome });
        } else {
          console.error("The set search failed.", message.message);
          setState({ status: "error", message: message.message });
        }
      };
      worker.onerror = (event) => {
        console.error("The set search worker crashed.", event.message);
        stopWorker();
        setState({ status: "error", message: event.message });
      };
      worker.postMessage(input);
    },
    [stopWorker],
  );

  const cancel = useCallback(() => {
    stopWorker();
    setState({ status: "idle" });
  }, [stopWorker]);

  return { state, start, cancel };
}
