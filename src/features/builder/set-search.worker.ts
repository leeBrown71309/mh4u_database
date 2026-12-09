/**
 * Runs the set search off the main thread: the page keeps scrolling and the user can cancel
 * (the page then terminates this worker).
 */
import { searchSets, type SearchInput, type SearchOutcome } from "./set-search";

export type WorkerRequest = SearchInput;

export type WorkerMessage =
  | { type: "progress"; done: number; found: number }
  | { type: "done"; outcome: SearchOutcome }
  | { type: "error"; message: string };

// The project compiles with the DOM types; the two members a worker uses are typed here instead of
// mixing in the conflicting WebWorker library.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage: (message: WorkerMessage) => void;
};

scope.onmessage = (event) => {
  const post = (message: WorkerMessage) => scope.postMessage(message);
  try {
    const outcome = searchSets(event.data, (done, found) => post({ type: "progress", done, found }));
    post({ type: "done", outcome });
  } catch (error) {
    post({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
};
