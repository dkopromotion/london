// app/best/page.js — the most in-demand creators, page 1.
import { notFound } from 'next/navigation'
import { getAllProfilesCached } from '@/lib/profiles'
import DirectoryPage from '@/components/DirectoryPage'
import { orderProfiles } from '../../lib/orderProfiles'
import { pageMetadata } from '../../lib/seo'
import { info } from '../../utils/info'
import {
  directoryDescription,
  directoryTitle,
  directoryTitleCore,
  getDirectoryCopy,
  LINK_GROUPS,
  SITE_KEYWORDS
} from '../../utils/landingPages'

export const revalidate = 3600

export const BEST_SEED = `${info.websiteId}-best`

export async function generateMetadata() {
  return pageMetadata({
    title: directoryTitle('best'),
    description: directoryDescription('best'),
    path: '/best'
  })
}

export default async function BestPage() {
  const organic = orderProfiles(await getAllProfilesCached(), { seedKey: BEST_SEED })
  if (!organic.length) {
    notFound()
  }

  return (
    <DirectoryPage
      heading={directoryTitleCore('best')}
      intro="The London creators drawing the most attention right now — handpicked from the full directory and refreshed continuously."
      description={directoryDescription('best')}
      organic={organic}
      basePath="/best"
      path="/best"
      page={1}
      keywords={['best', 'top', ...SITE_KEYWORDS]}
      copy={getDirectoryCopy('best')}
      breadcrumbs={[
        { name: info.companyName, path: '/' },
        { name: directoryTitleCore('best'), path: '/best' }
      ]}
      linkGroups={LINK_GROUPS}
    />
  )
}
