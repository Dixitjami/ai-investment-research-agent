const cacheStore = new Map();

export function getCachedValue(key) {
  const item = cacheStore.get(key);

  if (!item) {
    return null;
  }

  if (Date.now() > item.expiresAt) {
    cacheStore.delete(key);
    return null;
  }

  return item.value;
}

export function setCachedValue(key, value, ttlMs = 10 * 60 * 1000) {
  cacheStore.set(key, {
    value,
    expiresAt: Date.now() + ttlMs
  });
}
