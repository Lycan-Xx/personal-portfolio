const isBrowser = typeof window !== 'undefined' && typeof localStorage !== 'undefined';

export const readContentCache = (key) => {
  if (!isBrowser) return null;

  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || parsed.data == null || !parsed.expiry) return null;

    return {
      data: parsed.data,
      expiry: parsed.expiry,
      updatedAt: parsed.updatedAt || null,
      isStale: Date.now() > parsed.expiry,
    };
  } catch {
    return null;
  }
};

export const writeContentCache = (key, data, ttl) => {
  if (!isBrowser) return;

  try {
    localStorage.setItem(key, JSON.stringify({
      data,
      expiry: Date.now() + ttl,
      updatedAt: Date.now(),
    }));
  } catch {
    // A full or disabled localStorage should not break the feed.
  }
};

export const fetchWithTimeout = async (input, options = {}, timeout = 10000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    return await fetch(input, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
};

export const retryAsync = async (
  operation,
  { attempts = 5, baseDelay = 500, onRetry } = {},
) => {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === attempts) break;

      onRetry?.(attempt + 1, attempts);
      const delay = Math.min(baseDelay * (2 ** (attempt - 1)), 3000);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
};

export const fetchWithRetry = async (
  input,
  options = {},
  { timeout = 10000, attempts = 5, baseDelay = 500, onRetry } = {},
) => retryAsync(
  async () => {
    const response = await fetchWithTimeout(input, options, timeout);
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    return response;
  },
  { attempts, baseDelay, onRetry },
);
