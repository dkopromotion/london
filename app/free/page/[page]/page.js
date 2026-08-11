// app/free/page/[page]/page.js — crawlable pagination for the free directory.
import { notFound } from 'next/navigation'
import { getFreeProfilesCached } from '@/lib/profiles'
import DirectoryPage from '@/components/DirectoryPage'
import { getTotalPages, isAdsOnlyPage, orderProfiles } from '../../../../lib/orderProfiles'
import { pageMetadata } from '../../../../lib/seo'
import { getFreePageText, info } from '../../../../utils/info'
import {
  directoryDescription,
  directoryTitle,
  directoryTitleCore,
  getDirectoryCopy,
  LINK_GROUPS,
  SITE_KEYWORDS
} from '../../../../utils/landingPages'

export const revalidate = 3600
export const dynamicParams = true

const FREE_SEED = `${info.websiteId}-free`

function parsePage(rawPage) {
  const pageNumber = Number(rawPage)
  return Number.isInteger(pageNumber) && pageNumber >= 2 ? pageNumber : null
}

export async function generateStaticParams() {
  const organic = orderProfiles(await getFreeProfilesCached(), { seedKey: FREE_SEED })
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

  const organic = orderProfiles(await getFreeProfilesCached(), { seedKey: FREE_SEED })
  return {
    ...pageMetadata({
      title: directoryTitle('free', pageNumber),
      description: directoryDescription('free', pageNumber),
      path: `/free/page/${pageNumber}`
    }),
    robots: isAdsOnlyPage(organic.length, pageNumber)
      ? { index: false, follow: true }
      : { index: true, follow: true }
  }
}

export default async function PagedFreeDirectory({ params }) {
  const { page } = await params
  const pageNumber = parsePage(page)
  if (!pageNumber) {
    notFound()
  }

  const organic = orderProfiles(await getFreeProfilesCached(), { seedKey: FREE_SEED })
  if (pageNumber > (await getTotalPages(organic.length))) {
    notFound()
  }

  const heading = `${directoryTitleCore('free')} – ${info.pageLabel || 'Page'} ${pageNumber}`

  return (
    <DirectoryPage
      heading={heading}
      intro={getFreePageText()}
      description={directoryDescription('free', pageNumber)}
      organic={organic}
      basePath="/free"
      path={`/free/page/${pageNumber}`}
      page={pageNumber}
      keywords={['free', ...SITE_KEYWORDS]}
      copy={getDirectoryCopy('free')}
      breadcrumbs={[
        { name: info.companyName, path: '/' },
        { name: directoryTitleCore('free'), path: '/free' },
        { name: `${info.pageLabel || 'Page'} ${pageNumber}`, path: `/free/page/${pageNumber}` }
      ]}
      linkGroups={LINK_GROUPS}
    />
  )
}
