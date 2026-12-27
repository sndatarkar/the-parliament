import type { FeedPost } from "@/components/shared/FeedCard"

const MEETICULOUS_MAROON = "#960D32"

/** meeticulous.com with UTMs, so its analytics can tell the three styles apart. */
function meeticulousHref(style: string): string {
  return `https://meeticulous.com/?utm_source=nnawca&utm_medium=feed&utm_campaign=alumni_sponsor&utm_content=${style}`
}

// House ad(s) shown in the feed. Rendered by FeedCard's sponsored branch
// (Sponsored label + tagline + "Get Quote" → sponsorUrl). ponytail: static
// config, not a DB/admin surface. Add an Ad model only when ads
// need targeting, scheduling, impression counts, or self-serve buyers.
export const FEED_ADS: FeedPost[] = [
  {
    id: "ad-meeticulous-slots",
    // `name` tells the three styles apart in the admin ads report; the card shows sponsorName.
    name: "Meeticulous: slot picker",
    // Facebook-style link ad: sponsorTagline = normal primary text above the
    // thumbnail; headline + content = the card below it; sponsorCta = button.
    headline: "One link with your open slots",
    membership: "premium",
    timestamp: "",
    isSponsored: true,
    sponsorName: "Meeticulous",
    sponsorSubhead: "Paid appointment booking",
    sponsorUrl: meeticulousHref("slots"),
    sponsorTagline: "Clients pick a time and pay upfront by UPI.",
    content:
      "Meeticulous confirms the booking, updates your calendar and sends the reminders for you.",
    sponsorCta: "Get your booking link",
    sponsorAccent: MEETICULOUS_MAROON,
    image: "/ads/meeticulous-slots.webp",
    avatar: "/meeticulous-icon.png",
    borderType: "darkBlue",
    upvotes: 0,
    downvotes: 0,
    comments: 0,
    shares: 0,
  },
  {
    id: "ad-nnawca-advertise",
    name: "NNAWCA",
    headline: "Advertise to the JNV Nagpur alumni network",
    membership: "premium",
    timestamp: "",
    isSponsored: true,
    sponsorName: "NNAWCA",
    sponsorSubhead: "House ad · advertise with us",
    // /sponsorship is hidden until its amounts are filled in (config/hidden-pages.ts).
    sponsorUrl: "/contact",
    sponsorTagline: "Put your business in front of JNV Nagpur alumni.",
    content:
      "Your ad here, seen across the alumni feed — just ₹3,650 per year, one flat rate. Support NNAWCA and grow your business.",
    sponsorCta: "Advertise Here",
    // Member brand blue for the CTA + verified tick.
    sponsorAccent: "#009ae4",
    // Self-contained SVG banner (shapes/colours, no photo) in /public.
    image: "/nnawca-ad.svg",
    avatar: "/icon-192.png",
    borderType: "darkBlue",
    upvotes: 0,
    downvotes: 0,
    comments: 0,
    shares: 0,
  },
  {
    id: "ad-meeticulous-connect",
    // `name` tells the three styles apart in the admin ads report; the card shows sponsorName.
    name: "Meeticulous: connect, schedule, get paid",
    // Facebook-style link ad: sponsorTagline = normal primary text above the
    // thumbnail; headline + content = the card below it; sponsorCta = button.
    headline: "Your bookings, sorted in one place",
    membership: "premium",
    timestamp: "",
    isSponsored: true,
    sponsorName: "Meeticulous",
    sponsorSubhead: "Paid appointment booking",
    sponsorUrl: meeticulousHref("connect"),
    sponsorTagline: "Coach, consultant, tutor or trainer? Stop arranging sessions over DMs.",
    content:
      "Share one booking page. Clients choose a slot, pay and get their reminder. Free to start.",
    sponsorCta: "Start free",
    sponsorAccent: MEETICULOUS_MAROON,
    image: "/ads/meeticulous-connect.webp",
    avatar: "/meeticulous-icon.png",
    borderType: "darkBlue",
    upvotes: 0,
    downvotes: 0,
    comments: 0,
    shares: 0,
  },
  {
    id: "ad-meeticulous-paid",
    // `name` tells the three styles apart in the admin ads report; the card shows sponsorName.
    name: "Meeticulous: paid upfront",
    // Facebook-style link ad: sponsorTagline = normal primary text above the
    // thumbnail; headline + content = the card below it; sponsorCta = button.
    headline: "No payment to chase after the call",
    membership: "premium",
    timestamp: "",
    isSponsored: true,
    sponsorName: "Meeticulous",
    sponsorSubhead: "Paid appointment booking",
    sponsorUrl: meeticulousHref("paid"),
    sponsorTagline: "Get paid before the call even starts.",
    content:
      "Clients pay by UPI, card or netbanking when they book, so your time is always covered.",
    sponsorCta: "See how it works",
    sponsorAccent: MEETICULOUS_MAROON,
    image: "/ads/meeticulous-paid.webp",
    avatar: "/meeticulous-icon.png",
    borderType: "darkBlue",
    upvotes: 0,
    downvotes: 0,
    comments: 0,
    shares: 0,
  },
]

// Ad frequency by membership tier (the paid ladder — paying reduces/removes ads):
//   student   — capped teaser feed of ~3 real posts with ads woven in
//   associate — reduced: one ad after every 10 posts
//   premium / life / committee — ad-free
//   anything else (e.g. inactive) — base cadence, one ad after every 5 posts
export type AdTier = "student" | "associate" | "premium" | "life" | "committee" | string

// Base cadence: one ad after every AD_GAP real posts (the default / lowest tier).
export const AD_GAP = 5

// Reduced cadence for Associate — a real perk over the base tier.
export const AD_GAP_ASSOCIATE = 10

/**
 * Ad cadence for a tier: the number of real posts between ads, or `null` when the
 * tier is ad-free. Single source of truth shared by the server feed render
 * (injectFeedAds) and the client load-more (weaveFeedAds/adStateAfter) so the
 * every-N rhythm and ad-free tiers agree across pages. Student is handled
 * separately by injectFeedAds (capped teaser) and never load-mores.
 */
export function adGapFor(tier: AdTier): number | null {
  switch (tier) {
    case "premium":
    case "life":
    case "committee":
      return null // ad-free — the headline paid benefit
    case "associate":
      return AD_GAP_ASSOCIATE
    default:
      return AD_GAP
  }
}

// Rotation position carried across feed pages so load-more keeps the every-5
// cadence + ad order unbroken instead of restarting each page.
export interface FeedAdState {
  sinceAd: number // real posts shown since the last ad (phase within the gap)
  adIdx: number // next index into the rotation (round-robin via % ads.length)
}

/** Weave ads into one page of posts, continuing from `state`. Returns the woven
 *  page + the state for the next page. Pure — original array untouched. */
export function weaveFeedAds(
  posts: FeedPost[],
  state: FeedAdState,
  ads: FeedPost[] = FEED_ADS,
  gap: number = AD_GAP,
): { posts: FeedPost[]; state: FeedAdState } {
  if (ads.length === 0) return { posts, state }
  const out: FeedPost[] = []
  let { sinceAd, adIdx } = state
  for (const p of posts) {
    out.push(p)
    if (++sinceAd >= gap) {
      out.push(ads[adIdx++ % ads.length]) // cycle so ads recur
      sinceAd = 0
    }
  }
  return { posts: out, state: { sinceAd, adIdx } }
}

/** Rotation state after a page already woven with `realPosts` real posts — lets
 *  the client resume load-more from the server-rendered first page. `gap` must
 *  match the tier's cadence (adGapFor). */
export function adStateAfter(realPosts: number, gap: number = AD_GAP): FeedAdState {
  return { sinceAd: realPosts % gap, adIdx: Math.floor(realPosts / gap) }
}

// Splice ads into a feed page according to the viewer's tier. Returns a new
// array (original untouched).
export function injectFeedAds(
  posts: FeedPost[],
  tier: AdTier,
  ads: FeedPost[] = FEED_ADS,
): FeedPost[] {
  if (ads.length === 0 || posts.length === 0) return posts

  const gap = adGapFor(tier)
  if (gap === null) return posts // premium / life / committee: ad-free

  // Student: capped teaser feed — up to 3 real posts, with ads woven in and any
  // remaining ads appended so the full rotation still shows (post, ad, post,
  // post, ad, …leftover ads).
  if (tier === "student") {
    const real = posts.slice(0, 3)
    const out: FeedPost[] = []
    if (real[0]) out.push(real[0])
    if (ads[0]) out.push(ads[0])
    if (real[1]) out.push(real[1])
    if (real[2]) out.push(real[2])
    for (let i = 1; i < ads.length; i++) out.push(ads[i])
    return out
  }

  const { posts: out } = weaveFeedAds(posts, { sinceAd: 0, adIdx: 0 }, ads, gap)
  // Short feed that never reached the first gap still surfaces the rotation.
  if (!out.some((p) => p.isSponsored)) return [...out, ...ads]
  return out
}
