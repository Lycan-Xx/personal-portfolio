const RSS2JSON_BASE = 'https://api.rss2json.com/v1/api.json';

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const feeds = {
    medium: `https://medium.com/feed/${env.MEDIUM_HANDLE || env.VITE_MEDIUM_HANDLE || '@Lycan_Xx'}`,
    devto: `https://dev.to/feed/${env.DEVTO_HANDLE || env.VITE_DEVTO_HANDLE || 'lycan_xx'}`,
  };
  const apiKey = env.RSS2JSON_KEY || env.VITE_RSS2JSON_KEY;

  try {
    const results = await Promise.allSettled(
      Object.entries(feeds).map(async ([name, rssUrl]) => {
        const params = new URLSearchParams({ rss_url: rssUrl });
        if (apiKey) params.set('api_key', apiKey);

        const response = await fetch(`${RSS2JSON_BASE}?${params}`);
        // Keep rss2json's own explanation; it is the useful part of a failure
        const body = await response.text();
        const detail = body.trim().slice(0, 300);
        if (!response.ok) throw new Error(`${name} feed returned ${response.status}: ${detail}`);

        let data;
        try {
          data = JSON.parse(body);
        } catch {
          throw new Error(`${name} feed returned non-JSON: ${detail}`);
        }
        if (data.status !== 'ok' || !Array.isArray(data.items)) {
          throw new Error(`${name} feed returned an invalid response: ${detail}`);
        }

        return [name, data.items];
      }),
    );

    const payload = { feeds: { medium: [], devto: [] }, errors: [] };
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        const [name, items] = result.value;
        payload.feeds[name] = items;
      } else {
        const name = Object.keys(feeds)[index];
        const reason = String(result.reason?.message || result.reason);
        // The API key must never reach the logs, even if an upstream error echoes it
        console.error(`Blog feed "${name}" failed (${feeds[name]}):`, apiKey ? reason.replaceAll(apiKey, '[redacted]') : reason);
        payload.errors.push(name);
      }
    });

    const hasItems = Object.values(payload.feeds).some((items) => items.length > 0);
    return new Response(JSON.stringify(payload), {
      status: hasItems ? 200 : 502,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': hasItems ? 'public, max-age=900, stale-while-revalidate=3600' : 'no-store',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
