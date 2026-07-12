// lib/fleetAds.js
import { info } from '../utils/info'

// Central fleet controller (topcreatordb). Fetched server-side at ISR time so
// ads land in the raw HTML. These sites serve only TopCreatorPPC advertiser
// campaigns and the shared db ads — OnlyTraffic ads are filtered out (the OT
// feed can contain the same model twice under different tracking URLs).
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
    if (!Array.isArray(data?.profiles)) return null
    const profiles = data.profiles.filter((ad) => ad?.fleet?.provider !== 'onlytraffic')
    return profiles.length > 0 ? profiles : null
  } catch {
    // Controller unreachable — callers fall back to the shared db ads.
    return null
  }
}

// Map a fleet ad onto the shape orderProfiles/the grid expect.
// TopCreatorPPC advertiser campaigns take the top ad slots (group 0),
// the shared db ads fill in after them.
export function normalizeFleetAd(ad) {
  const adGroup = ad?.fleet?.provider === 'topcreator' ? 0 : 2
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
    source: ad?.source || (ad?.fleet?.provider === 'topcreator' ? 'topcreator-campaign' : 'fleet-db-ad'),
    title: ad?.fleet?.title || ad?.title || ad?.name || ad?.username || 'Untitled ad'
  }
}
