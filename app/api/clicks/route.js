import { NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { info } from '@/utils/info'

export const runtime = 'nodejs'

function getDateKey() {
  return new Date().toISOString().slice(0, 10)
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

  return NextResponse.json({ ok: true })
}
