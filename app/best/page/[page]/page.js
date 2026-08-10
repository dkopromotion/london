// app/best/page/[page]/page.js — crawlable pagination for the "best" list.
import { notFound } from 'next/navigation'
import { getAllProfilesCached } from '@/lib/profiles'
import DirectoryPage from '@/components/DirectoryPage'
import { getTotalPages, isAdsOnlyPage, orderProfiles } from '../../../../lib/orderProfiles'
import { pageMetadata } from '../../../../lib/seo'
import { info } from '../../../../utils/info'
import { getDirectoryCopy, LINK_GROUPS, SITE_KEYWORDS } from '../../../../utils/landingPages'

export const revalidate = 3600
export const dynamicParams = true

const BEST_SEED = `${info.websiteId}-best`

const now = new Date()
const month = now.toLocaleString('en-GB', { month: 'long' })
const year = now.getFullYear()
const description =
  'Discover the best OnlyFans accounts in London — the creators drawing the most attention right now, with free and paid subscriptions side by side.'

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
  const title = `Best London OnlyFans Models (Updated ${month} ${year}) – ${info.pageLabel || 'Page'} ${pageNumber}`

  return {
    ...pageMetadata({ title, description, path: `/best/page/${pageNumber}` }),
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
      heading={`Best London OnlyFans Models – ${info.pageLabel || 'Page'} ${pageNumber}`}
      intro="More of London's most in-demand creators, with sponsored profiles mixed through the list."
      description={description}
      organic={organic}
      basePath="/best"
      path={`/best/page/${pageNumber}`}
      page={pageNumber}
      keywords={['best', 'top', ...SITE_KEYWORDS]}
      copy={getDirectoryCopy('best')}
      breadcrumbs={[
        { name: info.companyName, path: '/' },
        { name: 'Best London OnlyFans Models', path: '/best' },
        { name: `${info.pageLabel || 'Page'} ${pageNumber}`, path: `/best/page/${pageNumber}` }
      ]}
      linkGroups={LINK_GROUPS}
    />
  )
}
