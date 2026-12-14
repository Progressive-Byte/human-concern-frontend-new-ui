const inflight = new Map();
const cache = new Map();

/**
 * Dedupes identical admin GETs while they are running and can cache the result for `ttlMs`.
 * `ttlMs = 0` means dedupe only — the next call after the request finishes is fresh.
 */
export function cachedAdminGet(key, fn, ttlMs = 0) {
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && hit.expires > now) return Promise.resolve(hit.value);

  if (inflight.has(key)) return inflight.get(key);

  const promise = Promise.resolve()
    .then(fn)
    .then((value) => {
      if (ttlMs > 0) cache.set(key, { value, expires: Date.now() + ttlMs });
      return value;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

export function clearAdminCache(prefix = "") {
  for (const key of Array.from(cache.keys())) {
    if (!prefix || key.startsWith(prefix)) cache.delete(key);
  }
}
