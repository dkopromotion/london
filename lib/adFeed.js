// lib/adFeed.js — the TCDB fleet ad feed is the single source of truth for ad
// inventory AND its priority order (managed at
// https://www.topcreatordb.com/dashboard/ad-feed).
//
// The document arrives PRE-ORDERED into blocks and must never be re-sorted:
//   1 = premium PPC (> $0.30/click, CPC desc)   2 = prio-1 campaigns
//   3 = remaining PPC ($0.30 and under)         4 = OnlyTraffic widget PPC
//   5 = prio 2-5 campaigns, then everything unranked
// A page may only lift the ads that FIT its keyword / URL path above that list
// (see lib/adRanking.js); everything else keeps the feed order underneath.
//
// Caching is deliberately generous: over-delivering an ad is acceptable, a slow
// page is not. The feed is rebuilt hourly upstream and CDN-cached there, so the
// Next fetch cache below is the only request this site makes per hour.

import { info } from '../utils/info'

const FEED_BASE = 'https://www.topcreatordb.com'
/** Upstream rebuilds hourly — polling faster would only burn requests. */
const FEED_REVALIDATE_SECONDS = 3600

const EMPTY_FEED = {
  goLink: '',
  ads: [],
  categoryBoost: [],
  categorySortExclusions: [],
  categoryPriorities: []
}

/** Fleet controller origin — also used by /api/clicks to forward click events. */
export function getControllerBase() {
  return (process.env.FLEET_CONTROLLER_URL || FEED_BASE).replace(/\/+$/, '')
}

function siteHost() {
  return String(info.siteUrl || '')
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '')
}

function feedUrl() {
  if (process.env.TOPCREATORDB_AD_FEED_URL) return process.env.TOPCREATORDB_AD_FEED_URL.trim()
  return `${FEED_BASE}/api/ad-feed?site=${encodeURIComponent(siteHost())}`
}

function text(value, limit = 400) {
  return typeof value === 'string' ? value.trim().slice(0, limit) : ''
}

function httpUrl(value) {
  const v = text(value, 2000)
  if (!v) return null
  if (v.startsWith('//')) return `https:${v}`
  return /^https?:\/\//i.test(v) ? v : null
}

function toFiniteNumber(value) {
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

/**
 * Map one feed ad into the profile shape the grid renders. Ad creatives are
 * hotlinked, never routed through /api/image-proxy — they are already
 * CDN-sized (~800px webp) and the proxy would re-encode them per request.
 */
function mapFeedAd(ad, index) {
  // clickUrl is used EXACTLY as given: TCDB PPC ads route through a billing
  // redirect and OnlyTraffic ads through their own tracker.
  const link = httpUrl(ad?.clickUrl)
  if (!link) return null
  const image = httpUrl(ad?.image)
  if (!image) return null

  const id = String(ad?.id || link)
  return {
    _id: { $oid: id },
    id,
    name: text(ad?.name, 120) || text(ad?.username, 120) || 'Creator',
    username: text(ad?.username, 120) || null,
    title: text(ad?.name, 120) || text(ad?.username, 120) || 'Untitled ad',
    bio: text(ad?.bio, 300) || null,
    image,
    imageBig: image,
    likes: toFiniteNumber(ad?.likes),
    price: text(ad?.price, 40),
    categories: Array.isArray(ad?.categories) ? ad.categories.map((c) => String(c).toLowerCase()) : [],
    country: text(ad?.country, 80),
    link,
    ad: true,
    male: false,
    adGroup: Number(ad?.block) || 5,
    source: text(ad?.source, 40) || 'tcdb',
    revenueModel: text(ad?.revenueModel, 40),
    campaignId: text(ad?.id, 120),
    // Position in the pre-ordered feed — the tiebreaker that preserves priority
    // once page-level category matching has lifted the best-fitting ads.
    feedIndex: index
  }
}

function normalizeBoostRules(rules) {
  if (!Array.isArray(rules)) return []
  return rules
    .map((rule) => ({
      tag: text(rule?.tag, 60).toLowerCase(),
      words: Array.isArray(rule?.words) ? rule.words.map((w) => text(w, 60).toLowerCase()).filter(Boolean) : []
    }))
    .filter((rule) => rule.tag && rule.words.length > 0)
}

function normalizeWordList(list) {
  if (!Array.isArray(list)) return []
  return list.map((word) => text(word, 60).toLowerCase()).filter(Boolean)
}

/** Last good feed, kept in module scope so a failing fetch never blanks a page. */
let lastGoodFeed = null

/**
 * The ad feed for this site. Never throws: an unreachable feed falls back to
 * the last good copy, and a cold failure yields an empty feed so pages build.
 */
export async function getAdFeed() {
  try {
    const res = await fetch(feedUrl(), {
      headers: { Accept: 'application/json' },
      next: { revalidate: FEED_REVALIDATE_SECONDS, tags: ['ad-feed'] }
    })
    if (!res.ok) throw new Error(`ad feed responded HTTP ${res.status}`)

    const json = await res.json()
    // Map and filter only — never sort. The feed order IS the priority.
    const ads = Array.isArray(json?.ads) ? json.ads.map(mapFeedAd).filter(Boolean) : []
    if (ads.length === 0) throw new Error('ad feed returned no usable ads')

    lastGoodFeed = {
      goLink: httpUrl(json?.goLink?.url) || '',
      ads,
      // Relevance tuning lives on the TCDB dashboard, not in this repo.
      categoryBoost: normalizeBoostRules(json?.categoryBoost),
      categorySortExclusions: normalizeWordList(json?.categorySortExclusions),
      categoryPriorities: normalizeWordList(json?.categoryPriorities)
    }
    return lastGoodFeed
  } catch (err) {
    console.error('[adFeed] feed unavailable:', err?.message)
    return lastGoodFeed || EMPTY_FEED
  }
}

/** First-party affiliate destination for this site (webcam / platform CTA). */
export async function getGoLink() {
  const feed = await getAdFeed()
  return feed.goLink
}
