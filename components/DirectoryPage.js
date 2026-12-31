// components/DirectoryPage.js — one shared server-rendered listing body.
//
// Layout is fixed across the site: heading, the interleaved card grid
// (1 organic card, then 3 ads, then 3 organic, 3 ads, …), then the long-form
// copy and the crawlable link blocks. Pagination spans organic profiles AND
// the ad roster, so a thin page keeps paginating until every ad has been shown.

import { InstagramProfilesGrid } from './InstagramProfilesGrid'
import JsonLd from './JsonLd'
import PageCopy, { LinkPills } from './PageCopy'
import { buildPage, getFallbackAds } from '../lib/orderProfiles'
import { breadcrumbJsonLd, collectionPageJsonLd, faqJsonLd } from '../lib/structuredData'
import OnlyTrafficServeRow from '@/components/OnlyTrafficServeRow'

export default async function DirectoryPage({
  heading,
  intro,
  description,
  organic = [],
  basePath = '',
  path,
  page = 1,
  keywords = [],
  copy = {},
  breadcrumbs = [],
  linkGroups = []
}) {
  const pagePath = path || (page > 1 ? `${basePath}/page/${page}` : basePath || '/')
  const { items, organicSlice, totalPages } = await buildPage(organic, page, {
    path: pagePath,
    keywords
  })
  const fallbackAds = getFallbackAds(items, [])

  return (
    <div>
      <JsonLd
        data={collectionPageJsonLd({
          name: heading,
          description,
          path: pagePath,
          profiles: organicSlice
        })}
      />
      {breadcrumbs.length > 0 ? <JsonLd data={breadcrumbJsonLd(breadcrumbs)} /> : null}
      {copy.faqs?.length ? <JsonLd data={faqJsonLd(copy.faqs)} /> : null}

      <div className="mx-auto mt-4 max-w-3xl lg:mx-0">
        <h1 className="mb-2 text-2xl font-bold">{heading}</h1>
        <p className="mb-4">{intro}</p>
      </div>

      <OnlyTrafficServeRow />

      <InstagramProfilesGrid
        profiles={items}
        fallbackAds={fallbackAds}
        currentPage={page}
        totalPages={totalPages}
        basePath={basePath}
      />

      <PageCopy sections={copy.sections || []} faqs={copy.faqs || []}>
        {linkGroups.map((group) => (
          <LinkPills key={group.heading} heading={group.heading} links={group.links} />
        ))}
      </PageCopy>
    </div>
  )
}
