// app/free/page.js
import { notFound } from 'next/navigation'
import { getFreeProfilesCached } from '@/lib/profiles'
import { InstagramProfilesGrid } from '@/components/InstagramProfilesGrid'
import JsonLd from '../../components/JsonLd'
import { getFallbackAds, orderProfiles, paginate } from '../../lib/orderProfiles'
import { pageMetadata } from '../../lib/seo'
import { breadcrumbJsonLd, collectionPageJsonLd } from '../../lib/structuredData'
import { getFreeMeta, getFreePageHeading, getFreePageText, info } from '../../utils/info'

export const revalidate = 86400

export async function generateMetadata() {
  const meta = getFreeMeta()
  return pageMetadata({ title: meta.title, description: meta.description, path: '/free' })
}

export default async function CountryFreePage() {
  const allProfiles = await getFreeProfilesCached()
  const ordered = orderProfiles(allProfiles, { seedKey: `${info.websiteId}-free` })
  if (!ordered.length) {
    notFound()
  }

  const { items, totalPages } = paginate(ordered, 1)
  const fallbackAds = getFallbackAds(ordered, items)
  const meta = getFreeMeta()

  return (
    <div>
      <JsonLd
        data={collectionPageJsonLd({
          name: meta.title,
          description: meta.description,
          path: '/free',
          profiles: items
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: info.companyName, path: '/' },
          { name: getFreePageHeading().trim(), path: '/free' }
        ])}
      />

      <div className="mx-auto mt-2 max-w-2xl lg:mx-0">
        <h1 className="text-lg font-medium">{getFreePageHeading()}</h1>
        <p>{getFreePageText()}</p>
      </div>

      <InstagramProfilesGrid
        profiles={items}
        fallbackAds={fallbackAds}
        currentPage={1}
        totalPages={totalPages}
        basePath="/free"
      />
    </div>
  )
}
