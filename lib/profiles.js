// lib/profiles.js
import { cache } from 'react'
import clientPromise from './mongodb'
import { info } from '../utils/info'
import { getFleetAds, normalizeFleetAd } from './fleetAds'
import {
  campaignToProfile,
  fetchCampaigns,
  fetchPpcOrders,
  ppcOrderToProfile
} from './onlytraffic'

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeDbDoc(doc, { isAd }) {
  const rawPrio = Number(doc?.prio)
  const adGroup = isAd ? (rawPrio === 1 ? 1 : 2) : null
  const title = doc?.name || doc?.username || doc?.title || 'Untitled ad'

  return {
    ...doc,
    _id: { $oid: doc._id.toString() },
    id: doc._id.toString(),
    price: doc.price?.toString() || '',
    country: (doc.country?.toString() || '').toLowerCase(),
    ad: isAd,
    adGroup,
    prio: adGroup,
    source: isAd ? 'db-ad' : 'db-post',
    title
  }
}

function buildPostQuery({ freeOnly = false } = {}) {
  const query = { tag: 'instagram' }

  if (info.dbCity) {
    query.city = { $regex: new RegExp(`^${escapeRegex(info.dbCity)}$`, 'i') }
  }
  if (info.dbCountry) {
    query.country = { $regex: new RegExp(`^${escapeRegex(info.dbCountry)}$`, 'i') }
  }
  if (freeOnly) {
    query.$or = [{ free: true }, { price: { $in: ['free', 'Free', 'FREE', '$0', '0'] } }]
  }

  return query
}

async function getDbProfiles({ freeOnly = false } = {}) {
  const client = await clientPromise
  const db = client.db(process.env.MONGODB_DB)

  const adsPromise = db.collection('ads').find({ tag: 'instagram' }).toArray()
  const postsPromise = db.collection('usernames').find(buildPostQuery({ freeOnly })).toArray()
  const [ads, posts] = await Promise.all([adsPromise, postsPromise])

  return {
    ads: ads.map((doc) => normalizeDbDoc(doc, { isAd: true })),
    posts: posts.map((doc) => normalizeDbDoc(doc, { isAd: false }))
  }
}

async function getOnlyTrafficProfiles(country) {
  const [ppcResult, campaignsResult] = await Promise.all([fetchPpcOrders(), fetchCampaigns()])

  const ppcAds =
    ppcResult?.status === 'success'
      ? (ppcResult.data || [])
          .map((order) => ppcOrderToProfile(order, country))
          .filter(Boolean)
      : []

  const campaignAds =
    campaignsResult?.status === 'success'
      ? (campaignsResult.data || [])
          .map((campaign) => campaignToProfile(campaign, country))
          .filter(Boolean)
      : []

  return {
    ppcAds,
    mainCampaigns: campaignAds.filter((campaign) => campaign.adGroup === 1),
    remainingCampaigns: campaignAds.filter((campaign) => campaign.adGroup !== 1)
  }
}

function mergeProfiles({ ads, posts }, onlyTraffic) {
  const priorityDbAds = ads.filter((ad) => ad.adGroup === 1)
  const remainingDbAds = ads.filter((ad) => ad.adGroup !== 1)

  return [
    ...onlyTraffic.ppcAds,
    ...onlyTraffic.mainCampaigns,
    ...priorityDbAds,
    ...onlyTraffic.remainingCampaigns,
    ...remainingDbAds,
    ...posts
  ]
}

export async function getAllProfiles() {
  const [fleetAds, dbProfiles] = await Promise.all([getFleetAds(), getDbProfiles()])

  // The fleet controller already merges OnlyTraffic, TopCreatorPPC campaigns
  // and the shared ads collection (deduped), so skip the direct integrations.
  if (fleetAds) {
    return [...fleetAds.map(normalizeFleetAd), ...dbProfiles.posts]
  }

  const onlyTraffic = await getOnlyTrafficProfiles(info.code)
  return mergeProfiles(dbProfiles, onlyTraffic)
}

export async function getFreeProfiles() {
  const [fleetAds, dbProfiles] = await Promise.all([
    getFleetAds(),
    getDbProfiles({ freeOnly: true })
  ])

  if (fleetAds) {
    return [...fleetAds.map(normalizeFleetAd), ...dbProfiles.posts]
  }

  const onlyTraffic = await getOnlyTrafficProfiles(info.code)
  return mergeProfiles(dbProfiles, onlyTraffic)
}

export async function getProfile(tag, name) {
  const client = await clientPromise
  const db = client.db(process.env.MONGODB_DB)

  let profile = await db.collection('ads').findOne({ tag, name })

  if (!profile) {
    profile = await db.collection('posts').findOne({ tag, name })
  }

  if (profile) {
    profile._id = { $oid: profile._id.toString() }
  }

  return profile
}

// Memoized versions to avoid duplicate database calls during a single request/build.
export const getAllProfilesCached = cache(getAllProfiles)
export const getFreeProfilesCached = cache(getFreeProfiles)
