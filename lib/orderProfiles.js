// lib/orderProfiles.js
// Server-side profile ordering. Runs in server components so the full grid is
// present in the HTML for crawlers.
//
// Ads come from the TCDB fleet feed and arrive pre-ordered by priority — we
// never re-sort them; a page may only lift the ads that fit its keyword / URL
// path above that order (lib/adRanking.js). Organic profiles are shuffled with
// a seed derived from the current UTC date, so cards rotate daily while every
// paginated route rendered the same day agrees on one order.
//
// Placement: 1 organic card, then 3 ads, then 3 organic, 3 ads, and so on.
// Pagination spans BOTH lists, so a thin page keeps paginating until the whole
// ad roster has been shown.

import { getAdFeed } from './adFeed'
import { adPageCount, adsPerPage, interleaveAds, rankAdsForPage, sliceAdsForPage } from './adRanking'

/** Organic cards per page; the ad run is layered on top of these. */
export const PAGE_SIZE = 18

const INVALID_IMAGE_VALUES = new Set(['', '0', 'unknown', 'undefined', 'null', 'false', 'nan'])

function hashSeed(value) {
  let hash = 2166136261
  const str = String(value)
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function mulberry32(seed) {
  let state = seed >>> 0
  return function next() {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function seededShuffle(items, rng) {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1))
    ;[copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]]
  }
  return copy
}

export function getProfileId(profile) {
  return profile?.id || profile?._id?.$oid || profile?._id || profile?.link || profile?.username
}

export function hasUsableImageUrl(imageUrl) {
  if (typeof imageUrl !== 'string') {
    return false
  }

  const normalized = imageUrl.trim()
  if (INVALID_IMAGE_VALUES.has(normalized.toLowerCase())) {
    return false
  }

  try {
    const parsed = new URL(normalized)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function getBestImageUrl(profile) {
  if (hasUsableImageUrl(profile?.imageBig)) {
    return profile.imageBig
  }

  if (hasUsableImageUrl(profile?.image)) {
    return profile.image
  }

  return null
}

/**
 * Organic images are resized through the proxy; ad creatives are hotlinked
 * as-is (already CDN-sized, and re-encoding them would cost us per request).
 */
export function getProxyUrl(imageUrl, width) {
  if (!hasUsableImageUrl(imageUrl)) {
    return null
  }

  return `/api/image-proxy?url=${encodeURIComponent(imageUrl)}&w=${width}`
}

export function getCardImageUrl(profile, width) {
  const url = getBestImageUrl(profile)
  if (!url) return null
  return isAdProfile(profile) ? url : getProxyUrl(url, width)
}

export function isAdProfile(profile) {
  return Boolean(profile?.ad || profile?.isAd)
}

export function isMaleProfile(profile) {
  return typeof profile?.male === 'string'
    ? profile.male.toLowerCase() === 'true'
    : Boolean(profile?.male)
}

function currentDaySeed() {
  return new Date().toISOString().slice(0, 10)
}

/** Organic profiles only, filtered and rotated for the day. */
export function orderProfiles(profiles, { includeMale = false, malesOnly = false, seedKey = '' } = {}) {
  const rng = mulberry32(hashSeed(`${seedKey}:${currentDaySeed()}`))

  let visible = profiles.filter((profile) => getBestImageUrl(profile) && !isAdProfile(profile))
  if (malesOnly) {
    visible = visible.filter(isMaleProfile)
  } else if (!includeMale) {
    visible = visible.filter((profile) => !isMaleProfile(profile))
  }

  return seededShuffle(visible, rng)
}

/**
 * Build one page: the organic slice plus this page's ad window, interleaved
 * 1 organic → 3 ads → 3 organic → 3 ads → …
 *
 * @param {object[]} orderedProfiles organic profiles for this listing
 * @param {number} page 1-based page number
 * @param {string} path page path — the ad ranker's strongest keyword signal
 * @param {string[]} keywords extra page keywords (category label, city, …)
 */
export async function buildPage(orderedProfiles, page = 1, { path = '/', keywords = [] } = {}) {
  const feed = await getAdFeed()
  const ads = rankAdsForPage(feed.ads, { path, keywords }, feed)
  const adWindow = adsPerPage(PAGE_SIZE)

  const organicPages = Math.max(1, Math.ceil(orderedProfiles.length / PAGE_SIZE))
  const totalPages = Math.max(organicPages, adPageCount(ads.length, adWindow))
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages)

  const organicSlice = orderedProfiles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return {
    items: interleaveAds(organicSlice, sliceAdsForPage(ads, safePage, adWindow)),
    organicSlice,
    page: safePage,
    totalPages,
    organicPages,
    totalProfiles: orderedProfiles.length,
    adTotal: ads.length
  }
}

/** Pages a listing has once the ad roster is counted — for generateStaticParams. */
export async function getTotalPages(organicTotal = 0) {
  const feed = await getAdFeed()
  return Math.max(
    Math.max(1, Math.ceil(organicTotal / PAGE_SIZE)),
    adPageCount(feed.ads.length, adsPerPage(PAGE_SIZE))
  )
}

/** Pages past the organic list carry sponsored cards only — keep them unindexed. */
export function isAdsOnlyPage(organicTotal, page) {
  return page > Math.max(1, Math.ceil(organicTotal / PAGE_SIZE))
}

// Ads not shown on the current page slice; the grid swaps these in when an
// image fails to load client-side.
export function getFallbackAds(pageItems, allAds = [], limit = 10) {
  const shownIds = new Set(pageItems.map(getProfileId))
  return allAds.filter((profile) => !shownIds.has(getProfileId(profile))).slice(0, limit)
}
