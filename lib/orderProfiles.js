// lib/orderProfiles.js
// Server-side profile ordering. Runs in server components so the full grid is
// present in the HTML for crawlers. The shuffle is seeded with the current UTC
// date: ads rotate daily, but every page/pagination route rendered on the same
// day agrees on one order (no hydration mismatch, no duplicates across pages).

const AD_INTERVAL = 3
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

export function getProxyUrl(imageUrl, width) {
  if (!hasUsableImageUrl(imageUrl)) {
    return null
  }

  return `/api/image-proxy?url=${encodeURIComponent(imageUrl)}&w=${width}`
}

export function getAdGroup(profile) {
  if (typeof profile?.adGroup === 'number') {
    return profile.adGroup
  }

  if (profile?.source === 'onlytraffic-ppc') {
    return 0
  }

  if (profile?.source === 'onlytraffic-campaign') {
    return Array.isArray(profile.tags) && profile.tags.some((tag) => String(tag).toLowerCase() === 'main')
      ? 1
      : 2
  }

  if (profile?.ad || profile?.isAd) {
    return Number(profile?.prio) === 1 ? 1 : 2
  }

  return null
}

export function isAdProfile(profile) {
  return Boolean(profile?.ad || profile?.isAd || typeof getAdGroup(profile) === 'number')
}

export function isMaleProfile(profile) {
  return typeof profile?.male === 'string'
    ? profile.male.toLowerCase() === 'true'
    : Boolean(profile?.male)
}

function currentDaySeed() {
  return new Date().toISOString().slice(0, 10)
}

export function orderProfiles(profiles, { includeMale = false, malesOnly = false, seedKey = '' } = {}) {
  const rng = mulberry32(hashSeed(`${seedKey}:${currentDaySeed()}`))

  let visible = profiles.filter((profile) => getBestImageUrl(profile))
  if (malesOnly) {
    visible = visible.filter(isMaleProfile)
  } else if (!includeMale) {
    visible = visible.filter((profile) => !isMaleProfile(profile))
  }

  const ads = visible.filter(isAdProfile)
  const regular = visible.filter((profile) => !isAdProfile(profile))

  // PPC ads first, then "main" campaigns, then the rest — shuffled within group.
  const orderedAds = [0, 1, 2].flatMap((group) =>
    seededShuffle(ads.filter((profile) => getAdGroup(profile) === group), rng)
  )

  const adsCopy = [...orderedAds]
  const regularCopy = [...regular]
  const ordered = []

  let sinceLastAd = 0
  while (regularCopy.length > 0) {
    ordered.push(regularCopy.shift())
    sinceLastAd += 1

    if (sinceLastAd === AD_INTERVAL && adsCopy.length > 0) {
      ordered.push(adsCopy.shift())
      sinceLastAd = 0
    }
  }

  return ordered
}

export function paginate(orderedProfiles, page) {
  const totalPages = Math.max(1, Math.ceil(orderedProfiles.length / PAGE_SIZE))
  const start = (page - 1) * PAGE_SIZE

  return {
    items: orderedProfiles.slice(start, start + PAGE_SIZE),
    totalPages,
    totalProfiles: orderedProfiles.length
  }
}

// Ads not shown on the current page slice; the grid swaps these in when an
// image fails to load client-side.
export function getFallbackAds(orderedProfiles, pageItems, limit = 10) {
  const shownIds = new Set(pageItems.map(getProfileId))

  return orderedProfiles
    .filter((profile) => isAdProfile(profile) && !shownIds.has(getProfileId(profile)))
    .slice(0, limit)
}
