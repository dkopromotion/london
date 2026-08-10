// lib/adRanking.js — page-level ad ranking and placement.
//
// Ranking rule (from the TCDB ad-feed spec): the feed arrives pre-ordered by
// priority and we never re-sort it. The only thing a page may do is lift the
// ads that actually FIT the page's keyword / URL path above that list; every
// remaining ad keeps the feed's priority order underneath.
//
// Placement rule: 1 organic card, then 3 ads, then 3 organic, then 3 ads, and
// so on. When the organic cards run out the ad run simply continues, so a thin
// landing page still burns through its slice of the roster.

const AD_RUN = 3
const ORGANIC_RUN = 3
const FIRST_ORGANIC_RUN = 1

function tokenize(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '')
}

/**
 * Everything on the page that can signal intent: the URL path plus the page's
 * own keywords (category label and db values, city name, English aliases…).
 */
export function buildPageSignals(context = {}) {
  const parts = [context.path, ...(Array.isArray(context.keywords) ? context.keywords : [])].filter(Boolean)

  return {
    // Collapsed slug for substring tests ("isot-rinnat" contains "rinnat").
    slug: slugify(parts.join(' ')),
    words: [...new Set(parts.flatMap(tokenize))]
  }
}

function adMatchTerms(ad) {
  return [...(Array.isArray(ad?.categories) ? ad.categories : []), ad?.country, ad?.name]
    .filter(Boolean)
    .flatMap((value) => {
      const words = tokenize(value)
      // Keep the collapsed form too, so "big-tits" matches a "bigtits" rule.
      return [...words, slugify(value)]
    })
    .filter(Boolean)
}

/**
 * Words the page is allowed to match ads on: its own tokens plus every ad-word
 * of a category-boost rule whose page-word appears in the URL slug. Sort
 * exclusions ("onlyfans", "instagram", …) are too generic to be a signal and
 * are dropped from both sides.
 */
function buildMatchVocabulary(signals, { categoryBoost = [], categorySortExclusions = [] } = {}) {
  const excluded = new Set(categorySortExclusions)
  const words = new Set()

  for (const word of signals.words) {
    if (word.length >= 3 && !excluded.has(word)) words.add(word)
  }
  if (signals.slug && !excluded.has(signals.slug)) words.add(signals.slug)

  for (const rule of categoryBoost) {
    const pageWordHit = signals.slug.includes(slugify(rule.tag)) || signals.words.includes(rule.tag)
    if (!pageWordHit) continue
    for (const word of rule.words) {
      if (!excluded.has(word)) words.add(word)
    }
  }

  return { words, excluded }
}

function scoreAd(ad, vocabulary, prioritySet) {
  let matched = false
  let priorityMatch = false

  for (const term of adMatchTerms(ad)) {
    if (vocabulary.excluded.has(term)) continue
    if (!vocabulary.words.has(term)) continue
    matched = true
    if (prioritySet.has(term)) priorityMatch = true
  }

  if (!matched) return 0
  return priorityMatch ? 2 : 1
}

/**
 * Best-fitting ads first (priority categories ahead of ordinary matches), then
 * the untouched feed priority order.
 */
export function rankAdsForPage(ads = [], context = {}, config = {}) {
  if (!Array.isArray(ads) || ads.length === 0) return []

  const signals = buildPageSignals(context)
  if (!signals.slug && signals.words.length === 0) return [...ads]

  const vocabulary = buildMatchVocabulary(signals, config)
  if (vocabulary.words.size === 0) return [...ads]

  const prioritySet = new Set(Array.isArray(config.categoryPriorities) ? config.categoryPriorities : [])

  return ads
    .map((ad, index) => ({ ad, index, score: scoreAd(ad, vocabulary, prioritySet) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.ad)
}

/**
 * How many ads one page consumes at the 1 / 3-3 cadence, e.g. 16 organic →
 * 1+3+3+3+3+3 organic cards with an ad run after each = 6 × 3 = 18 ads.
 */
export function adsPerPage(organicPerPage) {
  if (!organicPerPage || organicPerPage < 1) return AD_RUN * 6
  return AD_RUN * (1 + Math.ceil(Math.max(0, organicPerPage - FIRST_ORGANIC_RUN) / ORGANIC_RUN))
}

/**
 * The ad window for page N: start (N-1) × perPage down the ranked list and wrap
 * around, never repeating an ad inside a single page. Because the window always
 * advances by a full page, the whole roster is shown across the pagination.
 */
export function sliceAdsForPage(ads = [], page = 1, perPage = 18) {
  if (!Array.isArray(ads) || ads.length === 0) return []
  const size = Math.min(perPage, ads.length)
  const start = ((Math.max(1, page) - 1) * perPage) % ads.length
  const window = []
  for (let i = 0; i < size; i++) window.push(ads[(start + i) % ads.length])
  return window
}

/** Pages needed to show every ad in the roster at `perPage` ads per page. */
export function adPageCount(adTotal = 0, perPage = 18) {
  if (!adTotal || perPage < 1) return 1
  return Math.max(1, Math.ceil(adTotal / perPage))
}

/**
 * 1 organic, 3 ads, 3 organic, 3 ads, … Once the organic cards run out the
 * remaining ads of this page's window keep flowing, so a thin landing page
 * still delivers its full slice of the roster.
 */
export function interleaveAds(organic = [], ads = []) {
  if (!ads.length) return [...organic]

  const items = []
  let organicIndex = 0
  let adIndex = 0
  let organicRun = FIRST_ORGANIC_RUN

  while (organicIndex < organic.length || adIndex < ads.length) {
    for (let i = 0; i < organicRun && organicIndex < organic.length; i++, organicIndex++) {
      items.push(organic[organicIndex])
    }
    organicRun = ORGANIC_RUN

    if (adIndex >= ads.length) {
      // No ads left — flush the rest of the organic cards untouched.
      for (; organicIndex < organic.length; organicIndex++) items.push(organic[organicIndex])
      break
    }

    for (let i = 0; i < AD_RUN && adIndex < ads.length; i++, adIndex++) {
      items.push(ads[adIndex])
    }
  }

  return items
}
