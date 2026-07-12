// lib/fleetAds.js
import { info } from '../utils/info'

// Central fleet controller (topcreatordb). It merges every ad tier —
// OnlyTraffic PPC, TopCreatorPPC campaigns, the legacy Mongo ads collection,
// and revshare — deduped and ranked, with per-site rules in its fleetSites
// collection. Fetched server-side at ISR time so ads land in the raw HTML.
const DEFAULT_CONTROLLER = 'https://www.topcreatordb.com'

export function getControllerBase() {
  return (process.env.FLEET_CONTROLLER_URL || DEFAULT_CONTROLLER).replace(/\/+$/, '')
}

export async function getFleetAds({ limit = 60 } = {}) {
  const params = new URLSearchParams({
    site: info.websiteId,
    platform: 'onlyfans',
    limit: String(limit)
  })
  if (info.dbCountry) params.set('country', info.dbCountry)
  if (info.dbCity) params.set('city', info.dbCity)

  try {
    const res = await fetch(`${getControllerBase()}/api/publisher/fleet-ads?${params.toString()}`, {
      next: { revalidate: 3600, tags: ['fleet-ads'] }
    })
    if (!res.ok) return null
    const data = await res.json()
    return Array.isArray(data?.profiles) && data.profiles.length > 0 ? data.profiles : null
  } catch {
    // Controller unreachable — callers fall back to the direct integrations.
    return null
  }
}

// Map a fleet ad onto the shape orderProfiles/the grid expect.
export function normalizeFleetAd(ad) {
  const tier = ad?.fleet?.tier
  const adGroup = tier === 'onlytraffic-ppc' ? 0 : tier === 'campaign' ? 1 : 2
  const id =
    ad?.id ||
    (typeof ad?._id === 'string' ? ad._id : ad?._id?.$oid) ||
    ad?.fleet?.campaignId ||
    ad?.link

  return {
    ...ad,
    id,
    ad: true,
    adGroup,
    prio: adGroup,
    source:
      ad?.source ||
      (ad?.fleet?.provider === 'onlytraffic'
        ? ad?.fleet?.kind === 'ppc'
          ? 'onlytraffic-ppc'
          : 'onlytraffic-campaign'
        : 'fleet-campaign'),
    title: ad?.fleet?.title || ad?.title || ad?.name || ad?.username || 'Untitled ad'
  }
}
