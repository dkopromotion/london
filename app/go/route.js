import { resolveServeClick, visitorIpFromHeaders } from '@/lib/onlytrafficServe';

// First-party click relay for OnlyTraffic serve creatives. Tiles link here
// with the creative's click_token; we resolve it server-to-server on every
// click and 302 the visitor on, so no third-party ad links ever appear in the
// page HTML. An expired token or an outage leads to our own front page.
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const target = await resolveServeClick({
    token: searchParams.get('t') || '',
    ip: visitorIpFromHeaders(request.headers),
    userAgent: request.headers.get('user-agent') || '',
    uref: request.headers.get('referer') || '',
    fallback: searchParams.get('s') || '',
  });

  return new Response(null, {
    status: 302,
    headers: {
      Location: target || new URL('/', request.url).toString(),
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
