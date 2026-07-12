// app/free/page/[page]/page.js — crawlable pagination for the free directory.
import { notFound } from 'next/navigation'
import { getFreeProfilesCached } from '@/lib/profiles'
import { InstagramProfilesGrid } from '@/components/InstagramProfilesGrid'
import JsonLd from '../../../../components/JsonLd'
import { getFallbackAds, orderProfiles, paginate, PAGE_SIZE } from '../../../../lib/orderProfiles'
import { pageMetadata } from '../../../../lib/seo'
import { breadcrumbJsonLd, collectionPageJsonLd } from '../../../../lib/structuredData'
import { getFreeMeta, getFreePageHeading, getFreePageText, info } from '../../../../utils/info'

export const revalidate = 86400
export const dynamicParams = true

function parsePage(rawPage) {
  const pageNumber = Number(rawPage)
  return Number.isInteger(pageNumber) && pageNumber >= 2 ? pageNumber : null
}

export async function generateStaticParams() {
  const allProfiles = await getFreeProfilesCached()
  const ordered = orderProfiles(allProfiles, { seedKey: `${info.websiteId}-free` })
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

  const meta = getFreeMeta()
  const title = `${meta.title} – ${info.pageLabel || 'Page'} ${pageNumber}`

  return pageMetadata({ title, description: meta.description, path: `/free/page/${pageNumber}` })
}

export default async function PagedFreeDirectory({ params }) {
  const { page } = await params
  const pageNumber = parsePage(page)
  if (!pageNumber) {
    notFound()
  }

  const allProfiles = await getFreeProfilesCached()
  const ordered = orderProfiles(allProfiles, { seedKey: `${info.websiteId}-free` })
  const { items, totalPages } = paginate(ordered, pageNumber)

  if (!items.length || pageNumber > totalPages) {
    notFound()
  }

  const fallbackAds = getFallbackAds(ordered, items)
  const heading = `${getFreePageHeading().trim()} – ${info.pageLabel || 'Page'} ${pageNumber}`

  return (
    <div>
      <JsonLd
        data={collectionPageJsonLd({
          name: heading,
          description: getFreeMeta().description,
          path: `/free/page/${pageNumber}`,
          profiles: items
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: info.companyName, path: '/' },
          { name: getFreePageHeading().trim(), path: '/free' },
          { name: `${info.pageLabel || 'Page'} ${pageNumber}`, path: `/free/page/${pageNumber}` }
        ])}
      />

      <div className="mx-auto mt-2 max-w-2xl lg:mx-0">
        <h1 className="text-lg font-medium">{heading}</h1>
        <p>{getFreePageText()}</p>
      </div>

      <InstagramProfilesGrid
        profiles={items}
        fallbackAds={fallbackAds}
        currentPage={pageNumber}
        totalPages={totalPages}
        basePath="/free"
      />
    </div>
  )
}
