import { NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { getControllerBase } from '@/lib/fleetAds'
import { info } from '@/utils/info'

export const runtime = 'nodejs'

function getDateKey() {
  return new Date().toISOString().slice(0, 10)
}

// Forward the click to the fleet controller (topcreatordb) so TopCreatorPPC
// campaign clicks are billed centrally. Requires this site to be registered in
// the controller's trustedClickForwarders collection with the same secret.
// Best-effort: local recording never depends on it.
async function forwardClickToController(payload) {
  const secret = process.env.FLEET_CLICK_SECRET || ''
  if (!secret) return

  try {
    await fetch(`${getControllerBase()}/api/clicks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-otsp-controller-secret': secret
      },
      body: JSON.stringify({
        title: payload?.title || '',
        campaignId: payload?.campaignId || '',
        ownerUserId: payload?.ownerUserId || '',
        provider: payload?.provider || '',
        kind: payload?.kind || '',
        pagePath: payload?.pagePath || '',
        pageUrl: payload?.pageUrl || '',
        referrer: payload?.referrer || '',
        siteUrl: info.siteUrl,
        website: info.websiteId
      }),
      signal: AbortSignal.timeout(4000)
    })
  } catch {
    // Controller unreachable — the local click record below still counts.
  }
}

export async function POST(request) {
  let payload

  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const title = payload?.title?.toString().trim()

  if (!title) {
    return NextResponse.json({ error: 'Missing ad title' }, { status: 400 })
  }

  const forwardPromise = forwardClickToController(payload)

  const client = await clientPromise
  const db = client.db(process.env.MONGODB_DB)
  const collection = db.collection('Clicks')

  const website = info.websiteId
  const date = getDateKey()
  const timestamp = new Date()

  const existingItemResult = await collection.updateOne(
    { website, date, 'items.title': title },
    {
      $inc: {
        totalClicks: 1,
        'items.$.clicks': 1
      },
      $set: {
        updatedAt: timestamp
      },
      $setOnInsert: {
        website,
        date,
        createdAt: timestamp
      }
    }
  )

  if (!existingItemResult.matchedCount) {
    await collection.updateOne(
      { website, date },
      {
        $setOnInsert: {
          website,
          date,
          createdAt: timestamp
        },
        $set: {
          updatedAt: timestamp
        },
        $inc: {
          totalClicks: 1
        },
        $push: {
          items: {
            title,
            clicks: 1
          }
        }
      },
      { upsert: true }
    )
  }

  await forwardPromise

  return NextResponse.json({ ok: true })
}
