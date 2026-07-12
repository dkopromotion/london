// lib/seo.js
import { info } from '../utils/info'

// Next.js replaces (not merges) page-level openGraph, so every page builds a
// complete block: canonical, OG with siteName/locale, and Twitter card.
export function pageMetadata({ title, description, path }) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: info.companyName,
      locale: info.locale,
      title,
      description,
      url: path,
      images: ['/images/featured.jpg']
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/images/featured.jpg']
    }
  }
}
