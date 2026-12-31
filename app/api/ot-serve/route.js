import { fetchServeCreatives, visitorIpFromHeaders } from '@/lib/onlytrafficServe';

// Per-visitor proxy for the OnlyTraffic /serve endpoint. Serve responses are
// personal to one visitor and must never be cached or shared, so the ad tiles
// fetch through this route, which forwards the real visitor's IP / UA / page.
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const creatives = await fetchServeCreatives({
    ip: visitorIpFromHeaders(request.headers),
    userAgent: request.headers.get('user-agent') || '',
    pageUrl: searchParams.get('page') || request.headers.get('referer') || '',
    count: Math.min(12, Math.max(1, parseInt(searchParams.get('n'), 10) || 6)),
  });

  // Only ship what the tiles need — click_url (the third-party link) stays out.
  return Response.json(
    {
      creatives: creatives
        .filter(c => c?.click_token)
        .map(c => ({
          photo: c.photo && typeof c.photo === 'object' ? c.photo : null,
          username: c.username || null,
          likes: typeof c.likes === 'number' ? c.likes : null,
          click_token: c.click_token,
          click_fallback: c.click_fallback || null,
          impression_url: c.impression_url || null,
        })),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
