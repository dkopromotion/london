// lib/profiles.js — organic profiles from MongoDB.
//
// Ads do NOT come from this database: the TCDB fleet ad feed is the single
// source of truth for inventory AND priority (lib/adFeed.js). The `ads`
// collection was dropped as a source because those rows already reach us
// through the feed, and re-mixing them locally broke the published order.

import { cache } from 'react'
import clientPromise from './mongodb'
import { info } from '../utils/info'

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeDbDoc(doc) {
  return {
    ...doc,
    _id: { $oid: doc._id.toString() },
    id: doc._id.toString(),
    price: doc.price?.toString() || '',
    country: (doc.country?.toString() || '').toLowerCase(),
    categories: Array.isArray(doc.categories) ? doc.categories.map((c) => String(c).toLowerCase()) : [],
    ad: false,
    source: 'db-post',
    title: doc?.name || doc?.username || 'OnlyFans creator'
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

async function getDbPosts({ freeOnly = false } = {}) {
  const client = await clientPromise
  const db = client.db(process.env.MONGODB_DB)

  const posts = await db.collection('usernames').find(buildPostQuery({ freeOnly })).toArray()
  return posts.map(normalizeDbDoc)
}

export async function getAllProfiles() {
  return getDbPosts()
}

export async function getFreeProfiles() {
  return getDbPosts({ freeOnly: true })
}

/**
 * Landing-page filter: profiles whose categories, bio or name mention the
 * topic. Falls back to the full list when the match is too thin to fill a
 * page — a short page of the right creators still beats an empty one.
 */
export function filterProfilesByTopic(profiles, topic, { minimum = 8 } = {}) {
  const needle = String(topic || '').toLowerCase().replace(/-/g, ' ').trim()
  if (!needle) return profiles

  const matches = profiles.filter((profile) => {
    const categories = Array.isArray(profile.categories) ? profile.categories : []
    if (categories.some((c) => String(c).toLowerCase().replace(/-/g, ' ').includes(needle))) return true
    const haystack = `${profile.bio || ''} ${profile.description || ''} ${profile.name || ''} ${profile.username || ''}`
      .toLowerCase()
      .replace(/-/g, ' ')
    return haystack.includes(needle)
  })

  return matches.length >= minimum ? matches : profiles
}

// Memoized versions to avoid duplicate database calls during a single request/build.
export const getAllProfilesCached = cache(getAllProfiles)
export const getFreeProfilesCached = cache(getFreeProfiles)
