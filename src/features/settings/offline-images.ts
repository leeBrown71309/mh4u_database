import { imageUrl } from "@/data/links";

/** Must match the runtime cache name in `vite.config.ts`. */
const IMAGE_CACHE = "mh4u-images";
/** Parallel downloads: enough to be quick, low enough not to choke a phone connection. */
const CONCURRENCY = 6;

export interface DownloadProgress {
  done: number;
  failed: number;
  total: number;
}

/** Number of icons already stored for offline use, or `null` when the browser has no Cache API. */
export async function countCachedImages(): Promise<number | null> {
  if (!("caches" in window)) return null;
  try {
    const cache = await caches.open(IMAGE_CACHE);
    return (await cache.keys()).length;
  } catch (error) {
    // Private browsing modes may refuse storage access: report "unknown" rather than failing.
    console.warn("Could not read the image cache", error);
    return null;
  }
}

/**
 * Requests every icon once. The service worker stores each response in its image cache, so the
 * whole app then works offline. Failed images are counted, not retried: the user can run it again.
 */
export async function downloadAllImages(
  paths: string[],
  onProgress: (progress: DownloadProgress) => void,
  signal: AbortSignal,
): Promise<DownloadProgress> {
  const progress: DownloadProgress = { done: 0, failed: 0, total: paths.length };
  const queue = [...paths];

  const worker = async () => {
    while (queue.length > 0 && !signal.aborted) {
      const path = queue.shift()!;
      try {
        const response = await fetch(imageUrl(path), { signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        // Drain the body so the response is complete before it counts as downloaded.
        await response.blob();
        progress.done += 1;
      } catch (error) {
        if (signal.aborted) return;
        console.warn(`Could not download ${path}`, error);
        progress.failed += 1;
      }
      onProgress({ ...progress });
    }
  };

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return progress;
}
