// app/best/page/[page]/page.js — crawlable pagination for the "best" list.
import { notFound } from 'next/navigation'
import { getAllProfilesCached } from '@/lib/profiles'
import DirectoryPage from '@/components/DirectoryPage'
import { getTotalPages, isAdsOnlyPage, orderProfiles } from '../../../../lib/orderProfiles'
import { pageMetadata } from '../../../../lib/seo'
import { info } from '../../../../utils/info'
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

const BEST_SEED = `${info.websiteId}-best`


function parsePage(rawPage) {
  const pageNumber = Number(rawPage)
  return Number.isInteger(pageNumber) && pageNumber >= 2 ? pageNumber : null
}

export async function generateStaticParams() {
  const organic = orderProfiles(await getAllProfilesCached(), { seedKey: BEST_SEED })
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

  const organic = orderProfiles(await getAllProfilesCached(), { seedKey: BEST_SEED })
  return {
    ...pageMetadata({
      title: directoryTitle('best', pageNumber),
      description: directoryDescription('best', pageNumber),
      path: `/best/page/${pageNumber}`
    }),
    robots: isAdsOnlyPage(organic.length, pageNumber)
      ? { index: false, follow: true }
      : { index: true, follow: true }
  }
}

export default async function PagedBest({ params }) {
  const { page } = await params
  const pageNumber = parsePage(page)
  if (!pageNumber) {
    notFound()
  }

  const organic = orderProfiles(await getAllProfilesCached(), { seedKey: BEST_SEED })
  if (pageNumber > (await getTotalPages(organic.length))) {
    notFound()
  }

  return (
    <DirectoryPage
      heading={`${directoryTitleCore('best')} – ${info.pageLabel || 'Page'} ${pageNumber}`}
      intro="More of London's most in-demand creators, with sponsored profiles mixed through the list."
      description={directoryDescription('best', pageNumber)}
      organic={organic}
      basePath="/best"
      path={`/best/page/${pageNumber}`}
      page={pageNumber}
      keywords={['best', 'top', ...SITE_KEYWORDS]}
      copy={getDirectoryCopy('best')}
      breadcrumbs={[
        { name: info.companyName, path: '/' },
        { name: directoryTitleCore('best'), path: '/best' },
        { name: `${info.pageLabel || 'Page'} ${pageNumber}`, path: `/best/page/${pageNumber}` }
      ]}
      linkGroups={LINK_GROUPS}
    />
  )
}
