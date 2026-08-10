// app/[slug]/page.js — area and category landing pages. Rendering lives in
// ./view.js, shared with the /page/[page] pagination pages.
import { CATEGORY_SLUGS, CITY_SLUGS } from '@/utils/landingPages'
import LandingView, { buildLandingMetadata } from './view'

export const revalidate = 3600
export const dynamicParams = false

/** Prebuild every area and category page so they're static, fast and in the sitemap. */
export function generateStaticParams() {
  return [...CITY_SLUGS, ...CATEGORY_SLUGS].map((slug) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  return buildLandingMetadata(slug, 1)
}

export default async function LandingPage({ params }) {
  const { slug } = await params
  return <LandingView slug={slug} page={1} />
}
