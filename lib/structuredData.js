// lib/structuredData.js
import { info } from '../utils/info'
import { getBestImageUrl } from './orderProfiles'

function absoluteUrl(path) {
  return new URL(path, info.siteUrl).toString()
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: info.companyName,
    url: info.siteUrl
  }
}

export function collectionPageJsonLd({ name, description, path, profiles }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: absoluteUrl(path),
    isPartOf: {
      '@type': 'WebSite',
      name: info.companyName,
      url: info.siteUrl
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: profiles.length,
      itemListElement: profiles.map((profile, index) => {
        const image = getBestImageUrl(profile)
        return {
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Person',
            name: profile.name || profile.username || 'OnlyFans creator',
            url: profile.link,
            ...(image
              ? { image: absoluteUrl(`/api/image-proxy?url=${encodeURIComponent(image)}&w=420`) }
              : {})
          }
        }
      })
    }
  }
}

export function faqJsonLd(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: answer
      }
    }))
  }
}

export function breadcrumbJsonLd(crumbs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absoluteUrl(path)
    }))
  }
}
