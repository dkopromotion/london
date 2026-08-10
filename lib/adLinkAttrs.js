// lib/adLinkAttrs.js — SEO + click-tracking attributes for outbound links.
//
// Every paid link carries `sponsored` (paid placement), `nofollow` (belt and
// braces for engines that ignore `sponsored`) and `noopener` (never hand the
// advertiser a window.opener handle). Organic outbound links are not paid, so
// they stay on plain `nofollow noopener`.
//
// The `id` values are the click-tracking hooks. They repeat across cards on
// purpose — tracking selects on them, it does not treat them as unique.

export const AD_LINK_REL = 'sponsored nofollow noopener'
export const ORGANIC_LINK_REL = 'nofollow noopener'

export const AD_BUTTON_ID = 'adsb'
export const ORGANIC_BUTTON_ID = 'nonadsb'
export const AD_TITLE_ID = 'adstitle'
export const ORGANIC_TITLE_ID = 'nonadstitle'
export const AD_IMAGE_ID = 'adsi'
export const ORGANIC_IMAGE_ID = 'nonadsi'
export const PROFILE_BUTTON_ID = 'profilebutton'
export const WEBCAM_LINK_ID = 'webcam'

export function linkRel(isAd) {
  return isAd ? AD_LINK_REL : ORGANIC_LINK_REL
}

export function buttonId(isAd) {
  return isAd ? AD_BUTTON_ID : ORGANIC_BUTTON_ID
}

export function titleId(isAd) {
  return isAd ? AD_TITLE_ID : ORGANIC_TITLE_ID
}

export function imageId(isAd) {
  return isAd ? AD_IMAGE_ID : ORGANIC_IMAGE_ID
}
