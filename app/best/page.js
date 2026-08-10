// app/best/page.js — the most in-demand creators, page 1.
import { notFound } from 'next/navigation'
import { getAllProfilesCached } from '@/lib/profiles'
import DirectoryPage from '@/components/DirectoryPage'
import { orderProfiles } from '../../lib/orderProfiles'
import { pageMetadata } from '../../lib/seo'
import { info } from '../../utils/info'
import { getDirectoryCopy, LINK_GROUPS, SITE_KEYWORDS } from '../../utils/landingPages'

export const revalidate = 3600

const now = new Date()
const month = now.toLocaleString('en-GB', { month: 'long' })
const year = now.getFullYear()

const title = `Best London OnlyFans Models (Updated ${month} ${year})`
const description =
  'Discover the best OnlyFans accounts in London — the creators drawing the most attention right now, with free and paid subscriptions side by side.'

export const BEST_SEED = `${info.websiteId}-best`

export async function generateMetadata() {
  return pageMetadata({ title, description, path: '/best' })
}

export default async function BestPage() {
  const organic = orderProfiles(await getAllProfilesCached(), { seedKey: BEST_SEED })
  if (!organic.length) {
    notFound()
  }

  return (
    <DirectoryPage
      heading="Best London OnlyFans Models"
      intro="The London creators drawing the most attention right now — handpicked from the full directory and refreshed continuously."
      description={description}
      organic={organic}
      basePath="/best"
      path="/best"
      page={1}
      keywords={['best', 'top', ...SITE_KEYWORDS]}
      copy={getDirectoryCopy('best')}
      breadcrumbs={[
        { name: info.companyName, path: '/' },
        { name: 'Best London OnlyFans Models', path: '/best' }
      ]}
      linkGroups={LINK_GROUPS}
    />
  )
}
