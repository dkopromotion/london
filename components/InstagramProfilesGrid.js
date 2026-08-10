"use client"

// The grid renders synchronously from server-computed props, so the full page
// of profiles is present in the server HTML for crawlers. Client-side JS only
// adds nice-to-haves: broken-image replacement and ad click tracking.
// Pagination is real links (/page/N) so every profile is reachable without JS.
//
// Each outbound link carries its click-tracking id (lib/adLinkAttrs.js):
// image adsi/nonadsi, title adstitle/nonadstitle, button adsb/nonadsb.

import { useState } from "react"
import Link from "next/link"
import { getCardImageUrl, getProfileId, isAdProfile } from "../lib/orderProfiles"
import { buttonId, imageId, linkRel, titleId } from "../lib/adLinkAttrs"

function trackAdClick(profile) {
  if (!isAdProfile(profile) || typeof window === "undefined") {
    return
  }

  // Campaign meta lets the controller attribute the click; TCDB PPC ads also
  // bill through their own signed clickUrl.
  const payload = JSON.stringify({
    title: profile.title || profile.name || profile.username || "Untitled ad",
    campaignId: profile?.campaignId || profile?.id || "",
    provider: profile?.source || "",
    revenueModel: profile?.revenueModel || "",
    pagePath: window.location.pathname,
    pageUrl: window.location.href,
    referrer: document.referrer || ""
  })

  if (navigator.sendBeacon) {
    const blob = new Blob([payload], { type: "application/json" })
    navigator.sendBeacon("/api/clicks", blob)
    return
  }

  fetch("/api/clicks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true
  }).catch(() => {})
}

function pageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const pages = [1]
  const left = Math.max(2, currentPage - 1)
  const right = Math.min(totalPages - 1, currentPage + 1)

  if (left > 2) {
    pages.push("...")
  }
  for (let page = left; page <= right; page += 1) {
    pages.push(page)
  }
  if (right < totalPages - 1) {
    pages.push("...")
  }

  pages.push(totalPages)
  return pages
}

function pageHref(basePath, page) {
  if (page <= 1) {
    return basePath || "/"
  }
  return `${basePath}/page/${page}`
}

export function InstagramProfilesGrid({
  profiles = [],
  fallbackAds = [],
  currentPage = 1,
  totalPages = 1,
  basePath = ""
}) {
  const [items, setItems] = useState(profiles)
  const [usedFallbackIds, setUsedFallbackIds] = useState([])

  function handleImageError(profile) {
    const profileId = getProfileId(profile)

    setItems((previous) => {
      const shownIds = new Set(previous.map(getProfileId))
      const replacement = fallbackAds.find(
        (ad) =>
          !shownIds.has(getProfileId(ad)) &&
          !usedFallbackIds.includes(getProfileId(ad)) &&
          getProfileId(ad) !== profileId
      )

      if (!replacement) {
        return previous.filter((item) => getProfileId(item) !== profileId)
      }

      setUsedFallbackIds((used) => [...used, getProfileId(replacement)])
      return previous.map((item) => (getProfileId(item) === profileId ? replacement : item))
    })
  }

  return (
    <>
      <ul className="mx-auto mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
        {items.map((profile, index) => {
          const isAd = isAdProfile(profile)
          const eager = currentPage === 1 && index < 2
          const imageSrc = getCardImageUrl(profile, eager ? 560 : 420) || "/images/placeholder.jpg"
          const profileId = getProfileId(profile) || index
          const name = profile.name || profile.username || "OnlyFans creator"
          const altText = profile.name ? `${profile.name} on OnlyFans` : "OnlyFans profile"
          const rel = linkRel(isAd)
          const onClick = () => trackAdClick(profile)

          return (
            <li key={profileId} className="relative">
              <a
                href={profile.link}
                id={imageId(isAd)}
                target="_blank"
                rel={rel}
                onClick={onClick}
                onAuxClick={onClick}
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-gray-200 shadow-sm">
                  <img
                    alt={altText}
                    src={imageSrc}
                    width={600}
                    height={900}
                    className="absolute inset-0 h-full w-full rounded-lg object-cover"
                    loading={eager ? "eager" : "lazy"}
                    decoding="async"
                    fetchPriority={eager ? "high" : undefined}
                    referrerPolicy={isAd ? "no-referrer" : undefined}
                    onError={() => handleImageError(profile)}
                  />
                </div>
                <div className="pointer-events-none absolute inset-0 rounded-lg bg-gradient-to-t from-gray-900 via-transparent to-transparent opacity-60" />
              </a>
              <div className="absolute bottom-4 left-4 right-4">
                <h3 className="mb-2 truncate text-base tracking-tight text-white">
                  <a
                    href={profile.link}
                    id={titleId(isAd)}
                    target="_blank"
                    rel={rel}
                    onClick={onClick}
                    onAuxClick={onClick}
                    className="hover:underline"
                  >
                    {name}
                  </a>
                </h3>
                <a
                  href={profile.link}
                  id={buttonId(isAd)}
                  target="_blank"
                  rel={rel}
                  onClick={onClick}
                  onAuxClick={onClick}
                  className="rounded bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600"
                >
                  OnlyFans
                </a>
              </div>
            </li>
          )
        })}
      </ul>
      {totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {currentPage > 1 ? (
            <Link
              href={pageHref(basePath, currentPage - 1)}
              rel="prev"
              className="rounded-md px-3 py-2 text-sm text-blue-500 hover:bg-gray-200 md:px-4 md:text-base"
            >
              Prev
            </Link>
          ) : (
            <span className="cursor-not-allowed rounded-md px-3 py-2 text-sm text-gray-400 md:px-4 md:text-base">
              Prev
            </span>
          )}
          {pageNumbers(currentPage, totalPages).map((page, index) =>
            page === "..." ? (
              <span
                key={`ellipsis-${index}`}
                className="px-3 py-2 text-sm text-gray-600 md:px-4 md:text-base"
              >
                ...
              </span>
            ) : page === currentPage ? (
              <span
                key={`page-${page}`}
                aria-current="page"
                className="rounded-md bg-blue-500 px-3 py-2 text-sm text-white md:px-4 md:text-base"
              >
                {page}
              </span>
            ) : (
              <Link
                key={`page-${page}`}
                href={pageHref(basePath, page)}
                className="rounded-md px-3 py-2 text-sm text-blue-500 hover:bg-gray-200 md:px-4 md:text-base"
              >
                {page}
              </Link>
            )
          )}
          {currentPage < totalPages ? (
            <Link
              href={pageHref(basePath, currentPage + 1)}
              rel="next"
              className="rounded-md px-3 py-2 text-sm text-blue-500 hover:bg-gray-200 md:px-4 md:text-base"
            >
              Next
            </Link>
          ) : (
            <span className="cursor-not-allowed rounded-md px-3 py-2 text-sm text-gray-400 md:px-4 md:text-base">
              Next
            </span>
          )}
        </nav>
      )}
    </>
  )
}
