import { unstable_cache } from 'next/cache'

const ONLYTRAFFIC_BASE = 'https://partner.onlytraffic.com'
const ONLYTRAFFIC_LIMIT = 1000
const PPC_REVALIDATE_SECONDS = 60 * 60 * 2
const CAMPAIGN_REVALIDATE_SECONDS = 60 * 60 * 12

function formatLikes(value) {
  const likes = typeof value === 'number' ? value : Number(value) || 0

  if (likes >= 1_000_000) {
    return `${(likes / 1_000_000).toFixed(1)}M`
  }

  if (likes >= 1_000) {
    return `${(likes / 1_000).toFixed(1)}K`
  }

  return String(likes)
}

function formatPrice(value) {
  const price = typeof value === 'number' ? value : Number(value)

  if (!Number.isFinite(price) || price <= 0) {
    return 'free'
  }

  return `$${Number.isInteger(price) ? price : price.toFixed(2)}`
}

async function fetchOnlyTraffic(resource) {
  const apiKey = process.env.ONLYTRAFFIC_API?.trim()

  if (!apiKey) {
    return {
      status: 'error',
      error_code: 'NO_API_KEY',
      message: 'ONLYTRAFFIC_API not configured'
    }
  }

  const body = new URLSearchParams()
  body.append('limit', String(ONLYTRAFFIC_LIMIT))
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 10_000)

  try {
    const response = await fetch(`${ONLYTRAFFIC_BASE}/api/marketer?do=${resource}`, {
      method: 'POST',
      headers: {
        Authorization: apiKey,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json'
      },
      body: body.toString(),
      signal: controller.signal
    })

    const json = await response.json()

    if (!response.ok || json?.status === 'error') {
      return {
        status: 'error',
        error_code: json?.error_code || `HTTP_${response.status}`,
        message: json?.message || 'OnlyTraffic request failed'
      }
    }

    return json
  } catch (error) {
    return {
      status: 'error',
      error_code: 'FETCH_ERROR',
      message: error?.message || 'Failed to fetch OnlyTraffic API'
    }
  } finally {
    clearTimeout(timeoutId)
  }
}

export const fetchPpcOrders = unstable_cache(
  async () => fetchOnlyTraffic('ppc_orders'),
  ['onlytraffic-ppc-orders'],
  { revalidate: PPC_REVALIDATE_SECONDS }
)

export const fetchCampaigns = unstable_cache(
  async () => fetchOnlyTraffic('campaigns'),
  ['onlytraffic-campaigns'],
  { revalidate: CAMPAIGN_REVALIDATE_SECONDS }
)

export function hasMainTag(item) {
  return Array.isArray(item?.tags) && item.tags.some((tag) => String(tag).toLowerCase() === 'main')
}

function createOnlyTrafficId(prefix, value) {
  if (value != null && value !== '') {
    return `${prefix}-${value}`
  }

  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

export function ppcOrderToProfile(order, country = '', city = '') {
  if (!order?.model) {
    return null
  }

  const model = order.model
  const campaign = order.campaign || {}
  const url = order.url || campaign.url || ''
  const likesShort = formatLikes(model.likes)
  const title = model.name || model.username || `PPC ${order.id || ''}`.trim()

  return {
    _id: createOnlyTrafficId('onlytraffic-ppc', order.id || order.public_id),
    id: createOnlyTrafficId('onlytraffic-ppc', order.id || order.public_id),
    imageBig: model.picture || model.picture_thumb || null,
    image: model.picture_thumb || model.picture || null,
    country,
    city,
    name: model.name || null,
    username: model.username || null,
    link: url || null,
    bio: model.description || null,
    likes: likesShort,
    likes_short: likesShort,
    ad: true,
    adGroup: 0,
    prio: 0,
    price: formatPrice(model.price),
    source: 'onlytraffic-ppc',
    title
  }
}

export function campaignToProfile(campaign, country = '', city = '') {
  const account = campaign?.onlyfans_account

  if (!campaign || !account) {
    return null
  }

  const avatar = account.avatar || {}
  const image =
    avatar.thumbnail_640 ||
    avatar.thumbnail ||
    avatar.original ||
    account.demo_content?.[0]?.thumbnail ||
    account.demo_content?.[0]?.url ||
    null

  const isMain = hasMainTag(campaign)
  const title = account.name || campaign.name || account.username || `Campaign ${campaign.id || ''}`.trim()

  return {
    _id: createOnlyTrafficId('onlytraffic-campaign', campaign.id || campaign.public_id),
    id: createOnlyTrafficId('onlytraffic-campaign', campaign.id || campaign.public_id),
    imageBig: avatar.original || image,
    image,
    country,
    city,
    name: account.name || campaign.name || null,
    username: account.username || campaign.onlyfans_url || null,
    link: campaign.url || null,
    bio: account.about || null,
    likes: formatLikes(account.likes_count),
    likes_short: formatLikes(account.likes_count),
    ad: true,
    adGroup: isMain ? 1 : 2,
    prio: isMain ? 1 : 2,
    price: formatPrice(account.regular_price),
    tags: campaign.tags || [],
    source: 'onlytraffic-campaign',
    title
  }
}
