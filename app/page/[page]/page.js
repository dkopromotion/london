// app/page/[page]/page.js — crawlable pagination for the main directory.
// Static params cover the profile list AND the ad roster, so every ad in the
// feed is reachable even after the profiles run out.
import { notFound } from 'next/navigation'
import { getAllProfilesCached } from '@/lib/profiles'
import DirectoryPage from '@/components/DirectoryPage'
import { getTotalPages, isAdsOnlyPage, orderProfiles } from '../../../lib/orderProfiles'
import { pageMetadata } from '../../../lib/seo'
import { info, getPageHeading } from '../../../utils/info'
import { getDirectoryCopy, LINK_GROUPS, SITE_KEYWORDS } from '../../../utils/landingPages'

export const revalidate = 3600
export const dynamicParams = true

function parsePage(rawPage) {
  const pageNumber = Number(rawPage)
  return Number.isInteger(pageNumber) && pageNumber >= 2 ? pageNumber : null
}

export async function generateStaticParams() {
  const organic = orderProfiles(await getAllProfilesCached(), { seedKey: info.websiteId })
  const totalPages = await getTotalPages(organic.length)

  return Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => ({
    page: String(index + 2)
  }))
}

export async function generateMetadata({ params }) {
  const { page } = await params
  const pageNumber = parsePage(page)
  if (!pageNumber) {
    return {}
  }

  const organic = orderProfiles(await getAllProfilesCached(), { seedKey: info.websiteId })
  const title = `${info.defaultMeta.title} – ${info.pageLabel || 'Page'} ${pageNumber}`
  const description = `${info.defaultMeta.description} ${info.pageLabel || 'Page'} ${pageNumber}.`

  return {
    ...pageMetadata({ title, description, path: `/page/${pageNumber}` }),
    // Past the profile list a page carries sponsored cards only — keep it
    // crawlable (links still count) but out of the index.
    robots: isAdsOnlyPage(organic.length, pageNumber)
      ? { index: false, follow: true }
      : { index: true, follow: true }
  }
}

export default async function PagedDirectory({ params }) {
  const { page } = await params
  const pageNumber = parsePage(page)
  if (!pageNumber) {
    notFound()
  }

  const organic = orderProfiles(await getAllProfilesCached(), { seedKey: info.websiteId })
  if (pageNumber > (await getTotalPages(organic.length))) {
    notFound()
  }

  const heading = `${getPageHeading()} – ${info.pageLabel || 'Page'} ${pageNumber}`

  return (
    <DirectoryPage
      heading={heading}
      intro="Keep browsing the London directory — every page mixes local creators with the latest sponsored profiles."
      description={info.defaultMeta.description}
      organic={organic}
      basePath=""
      path={`/page/${pageNumber}`}
      page={pageNumber}
      keywords={SITE_KEYWORDS}
      copy={getDirectoryCopy('home')}
      breadcrumbs={[
        { name: info.companyName, path: '/' },
        { name: `${info.pageLabel || 'Page'} ${pageNumber}`, path: `/page/${pageNumber}` }
      ]}
      linkGroups={LINK_GROUPS}
    />
  )
}
