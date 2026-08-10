// app/page.js — the main directory, page 1.
import { notFound } from 'next/navigation'
import { getAllProfilesCached } from '@/lib/profiles'
import DirectoryPage from '@/components/DirectoryPage'
import { orderProfiles } from '../lib/orderProfiles'
import { pageMetadata } from '../lib/seo'
import { info } from '../utils/info'
import { getDirectoryCopy, LINK_GROUPS, SITE_KEYWORDS } from '../utils/landingPages'

export const revalidate = 3600

const title = "OnlyFans London – Discover London's Top OnlyFans Models"
const description =
  "Browse the ultimate list of OnlyFans London models. Find the most popular, unique, and trending OnlyFans creators based in London. Explore profiles, see who's hot, and discover your next favorite London model."

export async function generateMetadata() {
  return pageMetadata({ title, description, path: '/' })
}

export default async function CountryPage() {
  const organic = orderProfiles(await getAllProfilesCached(), { seedKey: info.websiteId })
  if (!organic.length) {
    notFound()
  }

  return (
    <DirectoryPage
      heading="OnlyFans London Models"
      intro="Explore the most complete overview of OnlyFans London models — free and paid accounts, updated continuously."
      description={description}
      organic={organic}
      basePath=""
      path="/"
      page={1}
      keywords={SITE_KEYWORDS}
      copy={getDirectoryCopy('home')}
      breadcrumbs={[{ name: info.companyName, path: '/' }]}
      linkGroups={LINK_GROUPS}
    />
  )
}
