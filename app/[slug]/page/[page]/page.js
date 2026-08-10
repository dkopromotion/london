// Pagination pages for a landing page — they keep the ad roster flowing after
// the page's own profiles run out, so every ad gets shown somewhere.
import { notFound } from 'next/navigation'
import { getTotalPages } from '@/lib/orderProfiles'
import { CATEGORY_SLUGS, CITY_SLUGS, getLandingKind } from '@/utils/landingPages'
import LandingView, { buildLandingMetadata, getLandingProfiles } from '../../view'

export const revalidate = 3600
export const dynamicParams = false

export async function generateStaticParams() {
  const params = []
  for (const slug of [...CITY_SLUGS, ...CATEGORY_SLUGS]) {
    const organic = await getLandingProfiles(slug)
    const totalPages = await getTotalPages(organic.length)
    for (let page = 2; page <= totalPages; page += 1) {
      params.push({ slug, page: String(page) })
    }
  }
  return params
}

export async function generateMetadata({ params }) {
  const { slug, page } = await params
  return buildLandingMetadata(slug, Number.parseInt(page, 10) || 1)
}

export default async function LandingPaginationPage({ params }) {
  const { slug, page: rawPage } = await params
  const page = Number.parseInt(rawPage, 10)
  if (!Number.isFinite(page) || page < 2 || !getLandingKind(slug)) notFound()
  return <LandingView slug={slug} page={page} />
}
