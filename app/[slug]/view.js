// Shared renderer for /[slug] and its /page/[page] pagination pages.
//
// Landing pages are thin on organic profiles, so pagination spans both lists:
// once the profiles run out the ad roster keeps flowing across pages until
// every ad has been shown.

import { notFound } from 'next/navigation'
import { getAllProfilesCached, filterProfilesByTopic } from '@/lib/profiles'
import DirectoryPage from '@/components/DirectoryPage'
import { getTotalPages, isAdsOnlyPage, orderProfiles } from '@/lib/orderProfiles'
import { pageMetadata } from '@/lib/seo'
import { info } from '@/utils/info'
import {
  getLandingCopy,
  getLandingKind,
  getRelatedLandingLinks,
  hashSeed,
  landingDescription,
  landingTitle,
  seededShuffle,
  SITE_KEYWORDS
} from '@/utils/landingPages'

/**
 * Organic cards a landing page shows in total, across its pages. Area pages are
 * seeded shuffles of the same city-wide pool, so an unlimited list would spawn
 * thousands of near-duplicate paginated URLs; the full directory lives on / and
 * its pagination. Deeper landing pages exist to finish showing the ad roster.
 */
const LANDING_ORGANIC_LIMIT = 36

function landingPath(slug, page) {
  return page > 1 ? `/${slug}/page/${page}` : `/${slug}`
}

/** Organic cards for a landing page, in that page's own order. */
export async function getLandingProfiles(slug, kind = getLandingKind(slug)) {
  const all = orderProfiles(await getAllProfilesCached(), { seedKey: `${info.websiteId}-${slug}` })
  // Area pages show the city-wide results in a per-area order so every page has
  // a distinct card mix; category pages filter with a broad fallback.
  const ordered = kind === 'city' ? seededShuffle(all, hashSeed(slug)) : filterProfilesByTopic(all, slug)
  return ordered.slice(0, LANDING_ORGANIC_LIMIT)
}

export async function buildLandingMetadata(slug, page = 1) {
  const copy = getLandingCopy(slug)
  if (!copy) return {}

  const organic = await getLandingProfiles(slug, copy.kind)

  return {
    ...pageMetadata({
      title: landingTitle(slug, page),
      description: landingDescription(slug, page),
      path: landingPath(slug, page)
    }),
    // Past the profile list a page carries sponsored cards only — keep it
    // crawlable (links still count) but out of the index.
    robots: isAdsOnlyPage(organic.length, page)
      ? { index: false, follow: true }
      : { index: true, follow: true }
  }
}

export default async function LandingView({ slug, page = 1 }) {
  const copy = getLandingCopy(slug)
  if (!copy) {
    notFound()
  }

  const organic = await getLandingProfiles(slug, copy.kind)
  if (!organic.length) {
    notFound()
  }
  if (page > (await getTotalPages(organic.length))) {
    notFound()
  }

  return (
    <DirectoryPage
      heading={page > 1 ? `${copy.heading} – Page ${page}` : copy.heading}
      intro={copy.intro}
      description={landingDescription(slug, page)}
      organic={organic}
      basePath={`/${slug}`}
      path={landingPath(slug, page)}
      page={page}
      // The slug is the page's strongest ad-targeting signal: /blonde lifts
      // blonde ads, /camden lifts local ones, before the feed priority list.
      keywords={[slug, copy.label, ...SITE_KEYWORDS]}
      copy={copy}
      breadcrumbs={[
        { name: info.companyName, path: '/' },
        { name: copy.heading, path: `/${slug}` }
      ]}
      linkGroups={[{ heading: 'Related searches', links: getRelatedLandingLinks(slug) }]}
    />
  )
}
