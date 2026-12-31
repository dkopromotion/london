/**
 * OnlyTraffic CPC widget serve API (Backend + First-party), same integration
 * as the other sites in the fleet (reference: ofarchive).
 * Endpoints: https://otsync.com/serve (creatives) and https://otsync.com/re
 * (click resolve). The serve response is personal to one visitor: fetch fresh
 * creatives on every page view, never cache or share between visitors
 * (tracking URLs expire in about 1 hour, cached clicks are not paid).
 *
 * Env (both are read when a page is built, so a change needs a redeploy):
 *   ONLYTRAFFIC_WIDGET_ID  - widget id (cpcw_xxxxxxxx)
 *   ONLYTRAFFIC_WIDGET_KEY - widget X-Api-Key (server-side only)
 */

const OTSYNC_BASE = 'https://otsync.com';
// Someone is waiting on both calls: past this the row stays away and a click
// goes to our own front page.
const TIMEOUT_MS = 4000;

function getServeConfig() {
  return {
    widgetId: (process.env.ONLYTRAFFIC_WIDGET_ID || '').trim(),
    apiKey: (process.env.ONLYTRAFFIC_WIDGET_KEY || '').trim(),
  };
}

/** Without both keys nothing is fetched. */
function isServeEnabled() {
  const { widgetId, apiKey } = getServeConfig();
  return Boolean(widgetId && apiKey);
}

async function callOtsync(path, params) {
  const url = new URL(path, OTSYNC_BASE);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value || '');
  try {
    const res = await fetch(url, {
      headers: { 'X-Api-Key': getServeConfig().apiKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/**
 * Fetch creatives for one visitor. ip / userAgent / pageUrl must describe the
 * real visitor request, not our server.
 */
export async function fetchServeCreatives({ ip, userAgent, pageUrl, count }) {
  if (!isServeEnabled()) return [];
  const json = await callOtsync('/serve', {
    w: getServeConfig().widgetId,
    n: String(count),
    tags_mode: 'auto',
    uip: ip,
    uua: userAgent,
    page: pageUrl,
  });
  return Array.isArray(json?.creatives) ? json.creatives : [];
}

/**
 * Resolve a click token server-to-server. Call on every click, never cache
 * (a token yields at most one billable click). uip/uua must describe the
 * visitor or the click is not paid. Returns the destination, or null.
 */
export async function resolveServeClick({ token, ip, userAgent, uref, fallback }) {
  if (!token || !isServeEnabled()) return null;
  const json = await callOtsync('/re', {
    t: token,
    uip: ip,
    uua: userAgent,
    uref,
    ...(fallback ? { s: fallback } : {}),
  });
  return json?.url || null;
}

export function visitorIpFromHeaders(headers) {
  return (
    headers.get('cf-connecting-ip') ||
    (headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    headers.get('x-real-ip') ||
    ''
  );
}
