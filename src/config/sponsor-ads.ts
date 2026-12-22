// The house sponsors for the value-first "always-on" slots: Rajmudra Media fills
// the email footer, Shubham Datarkar the pinned Messages/Notifications card.
// Copy/CTA live here so the surfaces + the admin dashboard stay in sync.

export const RAJMUDRA_AD = {
  /** Tracking id for the email slot — registered in config/ad-tracking.ts. */
  id: "ad-rajmudra",
  advertiser: "Rajmudra Media",
  tagline: "Websites, apps, SEO and ads, all from one team.",
  cta: "See our work",
  baseUrl: "https://rajmudramedia.com",
} as const

export function rajmudraHref(placement: string): string {
  return `${RAJMUDRA_AD.baseUrl}?utm_source=nnawca&utm_medium=${encodeURIComponent(placement)}&utm_campaign=alumni_sponsor`
}

export const SHUBHAM_DATARKAR_AD = {
  /** Tracking id — registered in config/ad-tracking.ts (knownAdIds + catalog). */
  id: "ad-shubham-datarkar",
  advertiser: "Shubham Datarkar",
  title: "Shubham Datarkar — Web & Digital Marketing",
  tagline: "Websites that turn visitors into customers — plus SEO & ads to get your business found.",
  cta: "Get a free consultation",
  baseUrl: "https://shubhamdatarkar.com",
  /** Avatar for the notification/message-style ad rows — his real brand icon
   *  (the square "Sd" mark) served from his site. */
  avatarUrl: "https://shubhamdatarkar.com/icon.png",
  /** One-line preview shown in the chat list row. */
  preview: "Websites that turn visitors into customers — plus SEO & ads.",
} as const

/**
 * Advertiser link carrying campaign UTMs so the sponsor can attribute traffic per
 * placement (email/alerts/…) in their own analytics. This is the sponsor's link,
 * separate from our on-platform delivery tracking (which uses the ad-beacon).
 */
export function sponsorHref(placement: string): string {
  const medium = encodeURIComponent(placement)
  return `${SHUBHAM_DATARKAR_AD.baseUrl}?utm_source=nnawca&utm_medium=${medium}&utm_campaign=alumni_sponsor`
}
