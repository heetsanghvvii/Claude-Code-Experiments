const json = (body, status = 200, cache = 'no-store') =>
  Response.json(body, { status, headers: { 'Cache-Control': cache } });

export async function GET(request) {
  const q = (new URL(request.url).searchParams.get('q') || '').trim().toLowerCase();
  if (!q || q.length > 80) return json({ error: 'bad_query' }, 400);
  const key = process.env.PEXELS_API_KEY;
  if (!key) return json({ error: 'not_configured' }, 503);

  let res;
  try {
    res = await fetch(`https://api.pexels.com/v1/search?per_page=30&query=${encodeURIComponent(q)}`, {
      headers: { Authorization: key },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return json({ error: 'unreachable' }, 502);
  }
  if (res.status === 429) return json({ error: 'busy' }, 429);
  if (!res.ok) return json({ error: 'upstream' }, 502);

  const data = await res.json();
  const photos = (data.photos || []).map((p) => ({
    id: p.id,
    src: p.src.large2x,
    by: p.photographer,
    url: p.url,
  }));
  return json({ photos }, 200, 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
}
