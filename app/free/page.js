// app/free/page.js — creators with a free subscription, page 1.
import { notFound } from 'next/navigation'
import { getFreeProfilesCached } from '@/lib/profiles'
import DirectoryPage from '@/components/DirectoryPage'
import { orderProfiles } from '../../lib/orderProfiles'
import { pageMetadata } from '../../lib/seo'
import { getFreeMeta, getFreePageHeading, getFreePageText, info } from '../../utils/info'
import { getDirectoryCopy, LINK_GROUPS, SITE_KEYWORDS } from '../../utils/landingPages'

export const revalidate = 3600

export const FREE_SEED = `${info.websiteId}-free`

export async function generateMetadata() {
  const meta = getFreeMeta()
  return pageMetadata({ title: meta.title, description: meta.description, path: '/free' })
}

export default async function FreeDirectory() {
  const organic = orderProfiles(await getFreeProfilesCached(), { seedKey: FREE_SEED })
  if (!organic.length) {
    notFound()
  }

  return (
    <DirectoryPage
      heading={getFreePageHeading().trim()}
      intro={getFreePageText()}
      description={getFreeMeta().description}
      organic={organic}
      basePath="/free"
      path="/free"
      page={1}
      keywords={['free', ...SITE_KEYWORDS]}
      copy={getDirectoryCopy('free')}
      breadcrumbs={[
        { name: info.companyName, path: '/' },
        { name: getFreePageHeading().trim(), path: '/free' }
      ]}
      linkGroups={LINK_GROUPS}
    />
  )
}
