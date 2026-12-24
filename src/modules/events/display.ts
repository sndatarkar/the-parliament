import type { Metadata } from "next"

const BASE = "https://nnawca.org"

// Event times are India wall-clock, but the server runs in UTC. Every read and
// write of an event time goes through here so the zone is never the machine's own.
const IST = "Asia/Kolkata"

/** "2026-12-27" + "10:00" typed by an organiser → the instant that is in India. */
export function istToDate(date: string, time: string): Date {
  return new Date(`${date}T${time}:00+05:30`)
}

export function formatEventDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: IST })
}

export function formatEventTime(d: Date): string {
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: IST })
}

/** Single date-and-time label for emails, e.g. "27 Dec 2026, 10:00 am". */
export function formatEventDateTime(d: Date): string {
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: IST })
}

/** Date + time range for the event page. */
export function formatEventWhen(start: Date, end: Date | null): string {
  const day = (d: Date) =>
    d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: IST })
  const time = (d: Date) =>
    d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: IST })
  if (!end) return `${day(start)} · ${time(start)}`
  if (day(start) === day(end)) return `${day(start)} · ${time(start)} – ${time(end)}`
  return `${day(start)} – ${day(end)}`
}

/** Invite wording: the weekday first, since people plan by it. */
export function formatEventInviteWhen(start: Date, end: Date | null): string {
  const weekday = start.toLocaleDateString("en-IN", { weekday: "long", timeZone: IST })
  return `${weekday}, ${formatEventWhen(start, end)}`
}

export function eventWhere(e: { mode: string; venue: string | null }): string {
  return e.mode === "online" ? "Online" : e.venue || "To be announced"
}

export interface ShareableEvent {
  id: string
  title: string
  description: string | null
  startsAt: Date
  venue: string | null
  shareImageUrl: string | null
  bannerAlt: string | null
}

/** Link-preview text: the description's first paragraph, or date and venue. */
export function eventSummary(e: Pick<ShareableEvent, "description" | "startsAt" | "venue">): string {
  const first = e.description?.trim().split(/\n\s*\n/)[0].replace(/\s+/g, " ").trim()
  if (!first) return [formatEventDate(e.startsAt), e.venue].filter(Boolean).join(" · ")
  return first.length > 160 ? `${first.slice(0, 159).trimEnd()}…` : first
}

export function eventMetadata(e: ShareableEvent): Metadata {
  const description = eventSummary(e)
  const url = `${BASE}/events/${e.id}`
  // The key must be absent, not undefined, when there is no upload: Next only
  // falls back to opengraph-image.tsx if `images` was never set.
  const images = e.shareImageUrl
    ? { images: [{ url: e.shareImageUrl, width: 1200, height: 630, alt: e.bannerAlt || e.title }] }
    : {}
  return {
    title: e.title,
    description,
    alternates: { canonical: url },
    openGraph: { title: e.title, description, url, type: "website", siteName: "NNAWCA", locale: "en_IN", ...images },
    twitter: { card: "summary_large_image", title: e.title, description, ...images },
  }
}
