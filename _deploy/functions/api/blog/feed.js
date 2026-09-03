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
        if (!response.ok) throw new Error(`${name} feed returned ${response.status}`);

        const data = await response.json();
        if (data.status !== 'ok' || !Array.isArray(data.items)) {
          throw new Error(`${name} feed returned an invalid response`);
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
        payload.errors.push(Object.keys(feeds)[index]);
      }
    });

    const hasItems = Object.values(payload.feeds).some((items) => items.length > 0);
    return new Response(JSON.stringify(payload), {
      status: hasItems ? 200 : 502,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=900, stale-while-revalidate=3600',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
