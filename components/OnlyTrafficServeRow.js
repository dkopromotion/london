'use client'

import { serveClickHref, useServeCreatives } from './useServeCreatives'

// 12 across the fleet. The columns below all divide 12, so the strip always
// ends on a full row.
const TILE_COUNT = 12

/**
 * OnlyTraffic CPC creatives as a dense strip above the profiles grid, the same
 * on every country site. The empty tiles are in the server HTML so nothing
 * moves when the creatives arrive; the strip only goes away when there is
 * nothing to show for this visitor. OT_SERVE_ENABLED comes from the Next config,
 * which sets it when both widget keys exist.
 */
export default function OnlyTrafficServeRow({ label = 'Ad', className = 'mt-4' }) {
  return process.env.OT_SERVE_ENABLED ? <ServeRow label={label} className={className} /> : null
}

function ServeRow({ label, className }) {
  const { creatives, tileRef } = useServeCreatives(TILE_COUNT)
  if (creatives?.length === 0) {
    return null
  }

  return (
    <ul data-ot-row className={`mx-auto grid w-full grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6 ${className}`}>
      {creatives
        ? creatives.map(creative => (
            <ServeTile key={creative.click_token} creative={creative} label={label} tileRef={tileRef} />
          ))
        : Array.from({ length: TILE_COUNT }, (_, index) => (
            <li key={index} aria-hidden="true" className="aspect-[3/4] rounded bg-gray-200" />
          ))}
    </ul>
  )
}

function ServeTile({ creative, label, tileRef }) {
  const name = creative.username || 'OnlyFans'
  const photo = creative.photo || {}
  const srcSet = ['200', '400', '800']
    .filter(size => photo[size])
    .map(size => `${photo[size]} ${size}w`)
    .join(', ')

  return (
    <li
      ref={tileRef}
      data-ot-imp={creative.impression_url || undefined}
      className="relative aspect-[3/4] overflow-hidden rounded bg-gray-200"
    >
      {/* No noreferrer: /go reads the page address from the click. */}
      <a href={serveClickHref(creative)} target="_blank" rel="sponsored nofollow noopener" className="block h-full">
        {photo['400'] || photo['200'] ? (
          <img
            src={photo['400'] || photo['200']}
            srcSet={srcSet}
            sizes="(min-width: 768px) 16vw, (min-width: 640px) 33vw, 50vw"
            alt={name}
            width={400}
            height={533}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-50"
        />
        <span className="absolute inset-x-3 bottom-3 text-white">
          <span className="block truncate text-sm">{name}</span>
          <span className="block text-xs uppercase tracking-wide text-white/80">{label}</span>
        </span>
      </a>
    </li>
  )
}
