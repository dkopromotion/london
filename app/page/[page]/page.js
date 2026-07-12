// app/page/[page]/page.js — crawlable pagination for the main directory.
import { getAllProfilesCached } from '@/lib/profiles'
import { notFound } from 'next/navigation'
import { InstagramProfilesGrid } from '../../../components/InstagramProfilesGrid'
import JsonLd from '../../../components/JsonLd'
import { getFallbackAds, orderProfiles, paginate, PAGE_SIZE } from '../../../lib/orderProfiles'
import { pageMetadata } from '../../../lib/seo'
import { breadcrumbJsonLd, collectionPageJsonLd } from '../../../lib/structuredData'
import { info, getPageHeading, getPageText } from '../../../utils/info'

export const revalidate = 86400
export const dynamicParams = true

function parsePage(rawPage) {
  const pageNumber = Number(rawPage)
  return Number.isInteger(pageNumber) && pageNumber >= 2 ? pageNumber : null
}

export async function generateStaticParams() {
  const allProfiles = await getAllProfilesCached()
  const ordered = orderProfiles(allProfiles, { seedKey: info.websiteId })
  const totalPages = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE))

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

  const title = `${info.defaultMeta.title} – ${info.pageLabel || 'Page'} ${pageNumber}`
  const description = `${info.defaultMeta.description} ${info.pageLabel || 'Page'} ${pageNumber}.`

  return pageMetadata({ title, description, path: `/page/${pageNumber}` })
}

export default async function PagedDirectory({ params }) {
  const { page } = await params
  const pageNumber = parsePage(page)
  if (!pageNumber) {
    notFound()
  }

  const allProfiles = await getAllProfilesCached()
  const ordered = orderProfiles(allProfiles, { seedKey: info.websiteId })
  const { items, totalPages } = paginate(ordered, pageNumber)

  if (!items.length || pageNumber > totalPages) {
    notFound()
  }

  const fallbackAds = getFallbackAds(ordered, items)
  const heading = `${getPageHeading()} – ${info.pageLabel || 'Page'} ${pageNumber}`

  return (
    <div>
      <JsonLd
        data={collectionPageJsonLd({
          name: heading,
          description: info.defaultMeta.description,
          path: `/page/${pageNumber}`,
          profiles: items
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: info.companyName, path: '/' },
          { name: `${info.pageLabel || 'Page'} ${pageNumber}`, path: `/page/${pageNumber}` }
        ])}
      />

      <div className="mx-auto mt-2 max-w-2xl lg:mx-0">
        <h1 className="text-lg font-medium">{heading}</h1>
        <p>{getPageText()}</p>
      </div>

      <InstagramProfilesGrid
        profiles={items}
        fallbackAds={fallbackAds}
        currentPage={pageNumber}
        totalPages={totalPages}
        basePath=""
      />
    </div>
  )
}
