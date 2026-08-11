// utils/landingPages.js
// Slug lists + long-form SEO copy for the /[slug] landing pages, and the
// under-the-grid content blocks used by the main directory pages.
//
// Two knobs only: SITE (the nouns this site talks about) and the two slug
// lists. Everything below them is generic, so the same file drops into any
// site in the fleet. Copy variants are picked with a per-slug seed, so two
// landing pages never read identically.

const now = new Date()
const month = now.toLocaleString('en-GB', { month: 'long' })
const year = now.getFullYear()
const updated = `${month} ${year}`

export const SITE_URL = 'https://www.london-onlyfans.com'

const SITE = {
  /** The place this directory covers, as used mid-sentence. */
  place: 'London',
  /** Adjective form: "London creators". */
  placeAdj: 'London',
  /** Wider region, for variety in copy. */
  region: 'the UK',
  /** What a "city" page is on this site — London splits into areas. */
  areaWord: 'area',
  areaWordPlural: 'areas',
  /** Site brand, used in breadcrumbs and closing copy. */
  brand: 'London OnlyFans Models'
}

/** Local landing pages: London neighbourhoods and boroughs. */
export const CITY_SLUGS = Object.freeze([
  'camden',
  'shoreditch',
  'soho',
  'chelsea',
  'kensington',
  'notting-hill',
  'hackney',
  'brixton',
  'croydon',
  'greenwich',
  'islington',
  'wembley',
  'stratford',
  'canary-wharf',
  'richmond',
  'wimbledon',
  'ealing',
  'hammersmith',
  'clapham',
  'fulham',
  'mayfair',
  'westminster',
  'peckham',
  'dalston',
  'walthamstow',
  'tottenham',
  'romford',
  'harrow',
  'barnet',
  'bromley'
])

/**
 * Category landing pages. The vocabulary deliberately mirrors the category
 * tags that come back on the TCDB ad feed, so a category page has real ad
 * supply to lift above the priority list (see lib/adRanking.js).
 */
export const CATEGORY_SLUGS = Object.freeze([
  'blonde',
  'brunette',
  'redhead',
  'ginger',
  'black-hair',
  'milf',
  'mature',
  'cougar',
  'teen',
  'college-girl',
  'student',
  'young',
  'petite',
  'curvy',
  'thick',
  'bbw',
  'chubby',
  'fit',
  'fitness',
  'athletic',
  'busty',
  'big-boobs',
  'natural',
  'big-ass',
  'pawg',
  'tattooed',
  'goth',
  'emo',
  'alt',
  'cosplay',
  'gamer',
  'egirl',
  'asian',
  'latina',
  'ebony',
  'indian',
  'arab',
  'muslim',
  'hijab',
  'amateur',
  'girlfriend-experience',
  'findom',
  'bdsm',
  'feet',
  'lingerie',
  'couples',
  'joi',
  'pov',
  'asmr',
  'roleplay',
  'trans',
  'cheap',
  'new',
  'top'
])

const citySet = new Set(CITY_SLUGS)
const categorySet = new Set(CATEGORY_SLUGS)

export function getLandingKind(slug) {
  if (citySet.has(slug)) return 'city'
  if (categorySet.has(slug)) return 'category'
  return null
}

export function formatSlugLabel(slug) {
  return String(slug || '')
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/** Deterministic seed per slug so copy variants are stable between builds. */
export function hashSeed(str) {
  let h = 0
  const s = String(str || '')
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

function pick(variants, seed, salt = 0) {
  return variants[(seed + salt) % variants.length]
}

function rotateTake(list, seed, count) {
  if (!list.length) return []
  const start = seed % list.length
  const out = []
  for (let i = 0; i < Math.min(count, list.length); i += 1) {
    out.push(list[(start + i) % list.length])
  }
  return out
}

/** Seeded shuffle (mulberry32) — each landing page shows a different card order. */
export function seededShuffle(items, seed) {
  const rand = (() => {
    let a = seed >>> 0
    return () => {
      a |= 0
      a = (a + 0x6d2b79f5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  })()
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

// ── Titles and meta descriptions ────────────────────────────────────────────
// One house format across the fleet, always ending in the current month:
//   "Asian OnlyFans Models from London — August 2026"
//   "London OnlyFans accounts tagged with #cosplay — August 2026"
// The first form is for categories that read as a description of the creator;
// everything else is phrased as a tag, which is what those words actually are.

/** Current month and year, appended to every title and description. */
export const MONTH_YEAR = updated

/** Categories that read naturally as "<Label> OnlyFans Models from <place>". */
const MODEL_ADJECTIVE_SLUGS = new Set([
  'blonde',
  'brunette',
  'redhead',
  'ginger',
  'black-hair',
  'milf',
  'mature',
  'cougar',
  'teen',
  'college-girl',
  'student',
  'young',
  'petite',
  'curvy',
  'thick',
  'bbw',
  'chubby',
  'fit',
  'athletic',
  'busty',
  'tattooed',
  'goth',
  'emo',
  'alt',
  'gamer',
  'egirl',
  'asian',
  'latina',
  'ebony',
  'indian',
  'arab',
  'muslim',
  'amateur',
  'trans',
  'new'
])

function tagForm(slug) {
  return `#${String(slug).replace(/-/g, '')}`
}

/** Title without the date suffix — also used as the page's H1. */
export function landingTitleCore(slug) {
  const kind = getLandingKind(slug)
  const label = formatSlugLabel(slug)
  if (kind === 'city') {
    return `OnlyFans Models from ${label}, ${SITE.place}`
  }
  if (MODEL_ADJECTIVE_SLUGS.has(slug)) {
    return `${label} OnlyFans Models from ${SITE.place}`
  }
  return `${SITE.place} OnlyFans accounts tagged with ${tagForm(slug)}`
}

/** Appends "– Page N" (when paginated) and the current month. */
export function withDate(core, page = 1) {
  const paged = page > 1 ? `${core} – Page ${page}` : core
  return `${paged} — ${MONTH_YEAR}`
}

export function landingTitle(slug, page = 1) {
  return withDate(landingTitleCore(slug), page)
}

export function landingDescription(slug, page = 1) {
  const kind = getLandingKind(slug)
  const label = formatSlugLabel(slug)
  const suffix = page > 1 ? ` Page ${page}.` : ''

  if (kind === 'city') {
    return `OnlyFans models and accounts from ${label}, ${SITE.place} — photos, subscription prices and direct links to every creator's official page. Free and paid accounts, updated ${MONTH_YEAR}.${suffix}`
  }
  if (MODEL_ADJECTIVE_SLUGS.has(slug)) {
    return `Browse ${label} OnlyFans models from ${SITE.place}: photos, subscription prices and direct links to each creator's official page. Free and paid accounts, updated ${MONTH_YEAR}.${suffix}`
  }
  return `Every ${SITE.place} OnlyFans account tagged ${tagForm(slug)} in one list — photos, prices and direct links to the creator's official page. Updated ${MONTH_YEAR}.${suffix}`
}

const DIRECTORY_TITLE_CORES = {
  home: `OnlyFans Models from ${SITE.place}`,
  free: `Free OnlyFans Models from ${SITE.place}`,
  best: `Best OnlyFans Models from ${SITE.place}`,
  males: `Male OnlyFans Models from ${SITE.place}`
}

const DIRECTORY_DESCRIPTIONS = {
  home: `The complete directory of OnlyFans models from ${SITE.place} — photos, subscription prices and direct links to every creator's official page. Free and paid accounts, updated ${MONTH_YEAR}.`,
  free: `Every ${SITE.place} OnlyFans creator with a free subscription, in one list. Follow for nothing, see how often they post, and pay only for the extras. Updated ${MONTH_YEAR}.`,
  best: `The most in-demand OnlyFans models from ${SITE.place} right now — photos, prices and direct links, with free and paid accounts side by side. Updated ${MONTH_YEAR}.`,
  males: `Male OnlyFans creators from ${SITE.place}: fitness, lifestyle, modelling and adult creators with photos, prices and direct links to their official pages. Updated ${MONTH_YEAR}.`
}

export function directoryTitleCore(kind) {
  return DIRECTORY_TITLE_CORES[kind] || DIRECTORY_TITLE_CORES.home
}

export function directoryTitle(kind, page = 1) {
  return withDate(directoryTitleCore(kind), page)
}

export function directoryDescription(kind, page = 1) {
  const base = DIRECTORY_DESCRIPTIONS[kind] || DIRECTORY_DESCRIPTIONS.home
  return page > 1 ? `${base} Page ${page}.` : base
}

// ── Long-form copy ──────────────────────────────────────────────────────────
// Every section is plain server-rendered prose under the cards: what the page
// covers, how the listings are built, how to use them, and what we don't do.

function cityCopy(slug) {
  const label = formatSlugLabel(slug)
  const seed = hashSeed(slug)
  const heading = landingTitleCore(slug)

  return {
    kind: 'city',
    label,
    heading,
    intro: pick(
      [
        `Browse OnlyFans creators around ${label} and the rest of ${SITE.place}. Updated ${updated}.`,
        `The ${label} edition of our ${SITE.place} directory: local creators first, then the rest of the city. Updated ${updated}.`,
        `OnlyFans models with ties to ${label}, ${SITE.place} — the full local list, refreshed ${updated}.`
      ],
      seed
    ),
    title: landingTitle(slug),
    description: landingDescription(slug),
    sections: [
      {
        heading: `OnlyFans creators in ${label}`,
        paragraphs: [
          pick(
            [
              `${label} is one of the busiest corners of ${SITE.place} for independent creators, and this page collects the OnlyFans accounts connected to it. Every card above links straight to the creator's own public OnlyFans page — there is no middleman, no sign-up wall on our side, and nothing private or leaked is hosted or linked here.`,
              `This page gathers the OnlyFans creators associated with ${label} and the surrounding ${SITE.areaWordPlural} of ${SITE.place}. Each listing is built from publicly available profile information and links directly to the creator's official page on OnlyFans.`,
              `Looking for OnlyFans models near ${label}? The grid above pulls together creators from ${label} and across ${SITE.place}, sorted so the most relevant local profiles surface first. Every card links out to the creator's own public page.`
            ],
            seed
          ),
          pick(
            [
              `Location data on OnlyFans is self-reported and often left blank, so we lead with creators who name ${label} or a neighbouring ${SITE.areaWord} and then fill the page with the wider ${SITE.place} list. That way the page stays useful even when only a handful of creators publish an exact ${SITE.areaWord}.`,
              `Because most creators keep their exact ${SITE.areaWord} private, this page mixes confirmed ${label} profiles with the broader ${SITE.place} directory. It is the honest way to build a local page: we never guess a location that a creator has not published.`,
              `Not every creator lists a neighbourhood, so the page shows ${label}-linked profiles alongside the rest of ${SITE.place}. We only use information creators have made public themselves — no guessing, no scraping of private posts.`
            ],
            seed,
            1
          )
        ]
      },
      {
        heading: `What you'll find on this ${label} page`,
        paragraphs: [
          `The mix changes as creators join and leave the platform, but a typical ${label} page covers a wide spread of styles and price points. Use the categories below the list to narrow things down, or open the free accounts page if you would rather start with creators who charge nothing to subscribe.`
        ],
        bullets: [
          `**Free and paid accounts** — some ${label} creators keep subscriptions free and sell extras, others price the feed itself.`,
          `**New and established creators** — brand-new profiles sit alongside accounts with years of posts behind them.`,
          `**Every style** — glamour, alternative, fitness, cosplay and everyday lifestyle creators all appear in the ${SITE.place} list.`,
          `**Direct links only** — each card opens the creator's official OnlyFans page in a new tab.`
        ]
      },
      {
        heading: `How to use the ${label} directory`,
        paragraphs: [
          pick(
            [
              `Scroll the grid, open anything that looks interesting in a new tab, and compare a few profiles before you subscribe. Free accounts are the low-risk way in: you can read the public feed, see how often the creator posts, and decide from there.`,
              `Browse the cards, open a few in new tabs and compare before committing to a subscription. Starting with a free account costs nothing and tells you how active a creator actually is.`,
              `Take your time with the grid — open several profiles, check how recently each one posted, and start with a free subscription if you are not sure. Nothing here requires an account on our side.`
            ],
            seed,
            2
          ),
          `Pagination at the bottom of the grid walks through the whole directory. Every page is a normal link, so you can bookmark or share any point in the list, and nothing needs JavaScript to load.`
        ]
      },
      {
        heading: `About this ${label} listing`,
        paragraphs: [
          `This page was last refreshed ${updated}. Listings are rebuilt automatically as profiles change, so counts and ordering move over time. We are not affiliated with OnlyFans, we do not host creator images permanently, and we never publish leaked or paywalled material — only what creators put on their public profile.`
        ]
      }
    ],
    faqs: [
      {
        question: `Are there OnlyFans creators in ${label}?`,
        answer: `Yes. ${label} and the ${SITE.areaWordPlural} around it have an active creator scene, and this page lists the OnlyFans accounts connected to it alongside the wider ${SITE.place} directory. New profiles are added as they appear.`
      },
      {
        question: `Is it free to browse ${label} OnlyFans accounts here?`,
        answer: `Completely free, and no account is needed on this site. Subscriptions happen on OnlyFans itself — see our free accounts page for creators who charge nothing to subscribe.`
      },
      {
        question: `How do you decide which creators are from ${label}?`,
        answer: `Only from what creators publish themselves: the location on their public profile and what they write in their bio. We never infer a location that has not been made public, which is why the page also shows other ${SITE.place} creators.`
      },
      {
        question: `How often is the ${label} list updated?`,
        answer: `Continuously — the directory rebuilds on a rolling schedule and this page was last updated ${updated}.`
      }
    ]
  }
}

function categoryCopy(slug) {
  const label = formatSlugLabel(slug)
  const lower = label.toLowerCase()
  const seed = hashSeed(slug)

  return {
    kind: 'category',
    label,
    heading: landingTitleCore(slug),
    intro: pick(
      [
        `Browse ${lower} OnlyFans creators from ${SITE.place}. Updated ${updated}.`,
        `The ${SITE.place} directory of ${lower} OnlyFans models and accounts — refreshed ${updated}.`,
        `Discover ${lower} creators on OnlyFans across ${SITE.place}. Full list, updated ${updated}.`
      ],
      seed
    ),
    title: landingTitle(slug),
    description: landingDescription(slug),
    sections: [
      {
        heading: `${label} OnlyFans creators in ${SITE.place}`,
        paragraphs: [
          pick(
            [
              `This page focuses on the ${lower} side of ${SITE.place}'s OnlyFans scene. The cards above are drawn from creators whose public profiles point that way, and every one links straight to their official OnlyFans page.`,
              `${SITE.place} has a deep creator pool, and this page filters it down to ${lower} accounts. Listings come from publicly available profile information only, and each card opens the creator's own page.`,
              `Fans searching for ${lower} creators in ${SITE.place} will find the relevant accounts collected here, pulled from public profile data and linked directly — no reposts, no mirrors, no leaked material.`
            ],
            seed
          ),
          pick(
            [
              `Category tags come from what creators write about themselves, so treat them as a starting point rather than a strict filter. If a page looks thin, the wider ${SITE.place} list underneath it keeps the page useful.`,
              `Categories on OnlyFans are self-declared and inconsistent, so we match on profile text as well as tags. When a niche is small we top the page up with the broader ${SITE.place} directory instead of showing an empty grid.`,
              `Because creators describe themselves in their own words, ${lower} listings are matched from bios and tags together. Where the niche is narrow, the rest of the ${SITE.place} list fills the page out.`
            ],
            seed,
            1
          )
        ]
      },
      {
        heading: `Why browse by category`,
        paragraphs: [
          `A directory of every creator in ${SITE.place} is a lot to scroll. Category pages cut it down to the profiles you actually came for, and they make it easy to compare a handful of similar creators before subscribing to any of them.`
        ],
        bullets: [
          `**Faster comparison** — similar creators side by side instead of scattered through the main list.`,
          `**Better price sense** — you can see what ${lower} accounts typically charge in ${SITE.place} before committing.`,
          `**Free options included** — free subscriptions appear here too; the free page collects all of them.`,
          `**Fresh listings** — the grid rebuilds automatically, so new ${lower} creators surface without us hand-editing anything.`
        ]
      },
      {
        heading: `Finding the right ${lower} creator`,
        paragraphs: [
          pick(
            [
              `Open a few profiles in new tabs and compare posting frequency, what is included in the subscription and what is sold separately. Creators who post regularly and describe their feed clearly are usually the safer subscription.`,
              `Check how recently each creator posted and how they describe what a subscription includes. A clear, current profile is a better signal than follower counts.`,
              `Look at what the subscription actually covers before you pay: many creators keep the feed free and sell extras, while others put everything behind the subscription itself.`
            ],
            seed,
            2
          ),
          `Everything you subscribe to is handled on OnlyFans itself — this site never asks for payment details, logins, or an account of any kind.`
        ]
      },
      {
        heading: `About this ${lower} listing`,
        paragraphs: [
          `Last refreshed ${updated}. ${SITE.brand} is not affiliated with OnlyFans. We show publicly available profile information, link out to official pages, and never host or link leaked or paywalled content.`
        ]
      }
    ],
    faqs: [
      {
        question: `How do I find ${lower} OnlyFans creators in ${SITE.place}?`,
        answer: `This page is that list — the grid above collects ${lower} creators from the ${SITE.place} directory. Click any card to open the creator's public OnlyFans page.`
      },
      {
        question: `Are there free ${lower} OnlyFans accounts?`,
        answer: `Often, yes. Plenty of creators keep subscriptions free and sell extra content separately. Our free accounts page collects every ${SITE.place} creator with a free subscription.`
      },
      {
        question: `How are ${lower} creators identified?`,
        answer: `From public profile information: the categories creators tag themselves with and the way they describe their content. Nothing is inferred from private or paywalled posts.`
      },
      {
        question: `How often does this ${lower} page change?`,
        answer: `It rebuilds on a rolling schedule — this page was last updated ${updated}, and card order rotates so the list does not go stale.`
      }
    ]
  }
}

export function getLandingCopy(slug) {
  const kind = getLandingKind(slug)
  if (kind === 'city') return cityCopy(slug)
  if (kind === 'category') return categoryCopy(slug)
  return null
}

/** Site-wide ad-targeting keywords; landing pages add their own slug on top. */
export const SITE_KEYWORDS = Object.freeze(['london', 'uk', 'british', 'england'])

/** Every landing page, linked from the directory pages so all are crawlable. */
export const LINK_GROUPS = Object.freeze([
  {
    heading: `OnlyFans by ${SITE.place} ${SITE.areaWord}`,
    links: CITY_SLUGS.map((slug) => ({
      href: `/${slug}`,
      label: `${formatSlugLabel(slug)} OnlyFans`
    }))
  },
  {
    heading: `Browse ${SITE.place} OnlyFans by category`,
    links: CATEGORY_SLUGS.map((slug) => ({
      href: `/${slug}`,
      label: `${formatSlugLabel(slug)} OnlyFans`
    }))
  }
])

/** Crawlable related links — rotated per page so the link blocks differ. */
export function getRelatedLandingLinks(slug, { cities = 10, categories = 10 } = {}) {
  const seed = hashSeed(slug)
  const otherCities = CITY_SLUGS.filter((s) => s !== slug)
  const otherCategories = CATEGORY_SLUGS.filter((s) => s !== slug)
  return [
    ...rotateTake(otherCities, seed, cities).map((s) => ({
      href: `/${s}`,
      label: `${formatSlugLabel(s)} OnlyFans`
    })),
    ...rotateTake(otherCategories, seed + 3, categories).map((s) => ({
      href: `/${s}`,
      label: `${formatSlugLabel(s)} ${SITE.place} OnlyFans`
    }))
  ]
}

// ── Copy for the main directory pages ───────────────────────────────────────

const DIRECTORY_COPY = {
  home: {
    sections: [
      {
        heading: `The ${SITE.place} OnlyFans directory`,
        paragraphs: [
          `This is a full index of OnlyFans creators connected to ${SITE.place}, built so you can see who is out there without scrolling social feeds or trusting a random list. Every card shows a public profile photo and links straight to the creator's own OnlyFans page — we are a signpost, not a host.`,
          `The directory rebuilds automatically, so new creators appear as they publish public profiles and the ordering rotates rather than freezing on the same faces. Last refreshed ${updated}.`
        ]
      },
      {
        heading: `Who you'll find here`,
        paragraphs: [
          `${SITE.place} has one of the most varied creator scenes anywhere, and the list reflects that: full-time creators alongside people posting a few times a month, free subscriptions alongside premium feeds.`
        ],
        bullets: [
          `**Glamour and fashion creators** — polished shoots, styling and behind-the-scenes content.`,
          `**Fitness and wellness** — trainers and athletes posting routines, progress and lifestyle content.`,
          `**Alternative and artistic** — tattooed, goth, emo and cosplay creators with a distinct look.`,
          `**Everyday lifestyle** — creators documenting ${SITE.place} life, nights out and day-to-day routines.`
        ]
      },
      {
        heading: `How the list is built`,
        paragraphs: [
          `Profiles come from publicly available information — the name, photo, price and description a creator publishes themselves. Nothing behind a paywall is copied, mirrored or linked, and no leaked material appears anywhere on this site.`,
          `Sponsored cards are mixed into the grid and are marked up as paid placements in the HTML, so search engines can tell them apart from the rest of the directory. Everything else in the list is there on merit.`
        ]
      },
      {
        heading: `Subscribing safely`,
        paragraphs: [
          `Every link opens the official OnlyFans page in a new tab. You will never be asked to log in, hand over payment details or create an account on this site — if a page ever asks you for that while claiming to be us, it is not us.`,
          `Free accounts are the sensible starting point: subscribe for nothing, read the public feed, and decide whether the paid extras are worth it. Our free page collects every ${SITE.place} creator currently offering that.`
        ]
      },
      {
        heading: `Browse by ${SITE.areaWord} and category`,
        paragraphs: [
          `If the full directory is too much to scroll, the ${SITE.areaWord} and category links below narrow it down — by neighbourhood, by look, or by the kind of content a creator makes. Each of those pages works exactly like this one, with its own paginated list.`
        ]
      }
    ],
    faqs: [
      {
        question: `How many OnlyFans creators are there in ${SITE.place}?`,
        answer: `The count moves constantly as creators join, pause and leave. This directory lists every ${SITE.place} creator we can confirm from public profile information, and it rebuilds on a rolling schedule — last updated ${updated}.`
      },
      {
        question: `Is this the official OnlyFans site?`,
        answer: `No. ${SITE.brand} is an independent directory with no affiliation to OnlyFans. We link to official creator pages; everything to do with subscriptions and payments happens on OnlyFans itself.`
      },
      {
        question: `Does it cost anything to browse?`,
        answer: `No. Browsing the directory is free and needs no account. Individual creators set their own subscription prices on OnlyFans, and many offer free subscriptions.`
      },
      {
        question: `Do you host leaked content?`,
        answer: `Never. We show publicly available profile photos and descriptions and link to official pages. Leaked, private or paywalled material is not hosted, linked or accepted here.`
      },
      {
        question: `How do I get listed or removed?`,
        answer: `Creators can contact us through the DMCA page to request removal or a correction. Listings are built from public information, and we act on verified requests promptly.`
      }
    ]
  },
  free: {
    sections: [
      {
        heading: `Free ${SITE.place} OnlyFans accounts`,
        paragraphs: [
          `Every creator on this page currently offers a free subscription: you can follow the account, read the public feed and see how often they post without paying anything up front. It is the least risky way to find creators worth paying for later.`,
          `Free does not mean everything is free. Most creators funding a free feed sell extras — pay-per-view messages, custom requests, bundles — so read what each profile says is included before you spend.`
        ]
      },
      {
        heading: `Why creators offer free subscriptions`,
        paragraphs: [
          `A free page grows an audience much faster than a paid one, and a bigger audience means more buyers for the extras. For fans, that trade is a good deal: you get to judge the feed before deciding whether anything behind it is worth buying.`
        ],
        bullets: [
          `**No up-front cost** — subscribe, browse, unsubscribe, all free.`,
          `**See the posting rhythm** — you can tell within a week whether a creator is active.`,
          `**Pay only for extras** — bundles and messages stay optional.`,
          `**Easy to leave** — unsubscribing from a free page costs nothing and nothing renews.`
        ]
      },
      {
        heading: `Getting the most out of a free account`,
        paragraphs: [
          `Subscribe to several at once, watch the feeds for a week or two, and keep the ones that post consistently. Creators who explain clearly what is included tend to be the ones worth paying for when you do spend.`,
          `Prices and free periods change often, so the free list is rebuilt automatically rather than hand-maintained — last refreshed ${updated}.`
        ]
      }
    ],
    faqs: [
      {
        question: `Are these OnlyFans accounts really free?`,
        answer: `The subscription is free at the time this page was built. Creators can change their pricing at any moment, and many sell additional content separately — always check the profile before spending.`
      },
      {
        question: `Do I need a card for a free subscription?`,
        answer: `OnlyFans asks for a payment card on signup as part of its age verification, even for free pages. The card is not charged unless you buy something.`
      },
      {
        question: `How do free creators earn?`,
        answer: `Through pay-per-view messages, custom content, tips and bundles. The free feed is the shop window, not the whole shop.`
      },
      {
        question: `How often is the free list updated?`,
        answer: `It rebuilds on a rolling schedule — last updated ${updated}. Creators who switch to paid drop off automatically at the next refresh.`
      }
    ]
  },
  best: {
    sections: [
      {
        heading: `The best ${SITE.place} OnlyFans creators`,
        paragraphs: [
          `This page highlights the ${SITE.place} accounts drawing the most attention right now — the creators people search for by name, the ones posting consistently, and the profiles that keep their subscribers around.`,
          `"Best" is a moving target: it rewards creators who post regularly and describe their feeds honestly, and it shifts as new names break through. The ranking rebuilds automatically rather than being frozen in place — last refreshed ${updated}.`
        ]
      },
      {
        heading: `What makes a creator stand out`,
        paragraphs: [
          `Popularity and quality are not the same thing, so it is worth checking a few things yourself before subscribing to whoever sits at the top of a list.`
        ],
        bullets: [
          `**Posting consistency** — an active feed beats a big follower count.`,
          `**Clear pricing** — profiles that say what the subscription includes tend to deliver it.`,
          `**Genuine interaction** — creators who reply to messages keep subscribers far longer.`,
          `**A distinct style** — the creators worth following usually do one thing better than anyone else.`
        ]
      },
      {
        heading: `Using this list`,
        paragraphs: [
          `Treat it as a shortlist rather than a verdict. Open several profiles, compare what each subscription actually covers, and start with a free account where one is offered. Every link here goes straight to the creator's official OnlyFans page.`
        ]
      }
    ],
    faqs: [
      {
        question: `How is "best" decided?`,
        answer: `From public signals — how visible a creator is, how active their profile is, and how much interest it attracts. It is a shortlist to explore, not an official ranking, and it changes as the directory rebuilds.`
      },
      {
        question: `Can new creators appear here?`,
        answer: `Yes. The list rebuilds automatically, so a new ${SITE.place} creator who starts drawing attention can appear within a refresh or two.`
      },
      {
        question: `Are the top creators the most expensive?`,
        answer: `Not usually. Plenty of the most popular accounts keep subscriptions free or cheap and earn through extras instead. Price is shown on each profile before you subscribe.`
      },
      {
        question: `How current is this page?`,
        answer: `Last updated ${updated}. It rebuilds on a rolling schedule as profiles change.`
      }
    ]
  },
  males: {
    sections: [
      {
        heading: `Male OnlyFans creators in ${SITE.place}`,
        paragraphs: [
          `Male creators are a fast-growing part of ${SITE.place}'s OnlyFans scene and are easy to miss in a general directory, so they get their own page here. Every listing links to the creator's official OnlyFans page.`,
          `The mix runs wide: fitness and training content, lifestyle and travel, modelling, and adult creators. As with the rest of the site, listings come from public profile information only — last refreshed ${updated}.`
        ]
      },
      {
        heading: `What to expect`,
        paragraphs: [
          `Male creators often price differently from the rest of the platform, with more free feeds and more of the value in direct messaging and custom requests. Reading the profile description matters more than the subscription price on its own.`
        ],
        bullets: [
          `**Fitness and training** — programmes, progress updates and coaching.`,
          `**Lifestyle and travel** — day-to-day content from creators living in and around ${SITE.place}.`,
          `**Modelling and fashion** — shoots, styling and behind-the-scenes work.`,
          `**Adult creators** — clearly labelled on their own profiles.`
        ]
      }
    ],
    faqs: [
      {
        question: `Are there male OnlyFans creators in ${SITE.place}?`,
        answer: `Yes, and the number keeps growing. This page collects the male creators in our ${SITE.place} directory so they are not buried in the main list.`
      },
      {
        question: `Do male creators offer free subscriptions?`,
        answer: `Many do, earning through messages, custom content and tips instead. Our free page lists every ${SITE.place} creator with a free subscription.`
      },
      {
        question: `How often is this page updated?`,
        answer: `It rebuilds on the same rolling schedule as the rest of the site — last updated ${updated}.`
      }
    ]
  }
}

/** Long-form content for a main directory page ('home' | 'free' | 'best' | 'males'). */
export function getDirectoryCopy(kind) {
  return DIRECTORY_COPY[kind] || DIRECTORY_COPY.home
}
