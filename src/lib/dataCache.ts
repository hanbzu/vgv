/**
 * A one-day cache of downloaded data (Overpass, Catastro) in the browser's
 * Cache Storage, so switching back and forth between places doesn't download
 * them again. Inspect or clear it in DevTools → Application → Cache Storage → "vgv-data".
 *
 * Every call swallows errors: without Cache Storage (old browser, private
 * mode, plain http) the app still works, just without the cache.
 */

const CACHE_NAME = "vgv-data";
const TTL_MS = 24 * 60 * 60 * 1000;
const SAVED_AT = "x-vgv-saved-at";

/** Cache Storage keys must be URLs; this one is never fetched, it only names the request */
function keyFor(request: string): string {
  return `https://vgv.cache/?k=${encodeURIComponent(request)}`;
}

/** True if a cached answer saved at this time is still under a day old */
function isFresh(res: Response): boolean {
  return Date.now() - Number(res.headers.get(SAVED_AT) ?? 0) < TTL_MS;
}

/** The cached answer to this request (a query or URL), or null if absent or older than a day */
export async function readCached(request: string): Promise<string | null> {
  try {
    const res = await (await caches.open(CACHE_NAME)).match(keyFor(request));
    return res && isFresh(res) ? await res.text() : null;
  } catch {
    return null;
  }
}

/** Saves the answer to this request and drops any entries older than a day */
export async function writeCached(request: string, text: string): Promise<void> {
  try {
    const cache = await caches.open(CACHE_NAME);
    for (const req of await cache.keys()) {
      const res = await cache.match(req);
      if (res && !isFresh(res)) await cache.delete(req);
    }
    const headers = { "content-type": "text/plain", [SAVED_AT]: String(Date.now()) };
    await cache.put(keyFor(request), new Response(text, { headers }));
  } catch {
    // No cache available; nothing to do.
  }
}
