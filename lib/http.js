export async function fetchWithRetry(url, options = {}, retries = 2) {
  let lastError;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          Accept: "application/json",
          ...(options.headers || {})
        },
        cache: "no-store"
      });

      if (response.ok) {
        return response;
      }

      const body = await response.text();
      lastError = new Error(`Request failed with ${response.status}: ${body.slice(0, 240)}`);
    } catch (error) {
      lastError = error;
    }

    if (attempt < retries) {
      await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }

  throw lastError;
}

export function requireEnv(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is missing. Add it to .env.local before running analysis.`);
  }

  return value;
}
