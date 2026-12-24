import { describe, it, expect } from "vitest"
import {
  eventMetadata, eventSummary, eventWhere, formatEventDate, formatEventDateTime, formatEventInviteWhen,
  formatEventTime, formatEventWhen, istToDate,
} from "@/modules/events/display"

// These must hold on a UTC server (Vercel) and on a developer's IST laptop, so
// instants are compared as ISO strings and never via the machine's own zone.
describe("istToDate", () => {
  it("reads the typed date and time as India time", () => {
    expect(istToDate("2026-12-27", "10:00").toISOString()).toBe("2026-12-27T04:30:00.000Z")
  })
  it("crosses the UTC date line for early-morning events", () => {
    expect(istToDate("2026-12-27", "00:00").toISOString()).toBe("2026-12-26T18:30:00.000Z")
  })
  it("gives an invalid date for a time that does not exist", () => {
    expect(Number.isNaN(istToDate("2026-12-27", "25:00").getTime())).toBe(true)
  })
})

describe("event date and time labels", () => {
  it("shows the India date at both ends of the day", () => {
    expect(formatEventDate(istToDate("2026-12-27", "00:00"))).toBe("Dec 27, 2026")
    expect(formatEventDate(istToDate("2026-12-27", "23:59"))).toBe("Dec 27, 2026")
  })
  it("shows the India time that was typed", () => {
    expect(formatEventTime(istToDate("2026-12-27", "10:00"))).toMatch(/^10:00\sAM$/)
  })
  it("shows the India date and time in emails", () => {
    expect(formatEventDateTime(istToDate("2026-12-27", "00:15"))).toMatch(/^27 Dec 2026, 12:15\sam$/)
  })
  it("shows one date with a time range for a same-day event", () => {
    const label = formatEventWhen(istToDate("2026-12-27", "10:00"), istToDate("2026-12-27", "17:00"))
    expect(label).toMatch(/^27 Dec 2026 · 10:00\sam – 5:00\spm$/)
  })
  it("shows only the start when there is no end", () => {
    expect(formatEventWhen(istToDate("2026-12-27", "10:00"), null)).toMatch(/^27 Dec 2026 · 10:00\sam$/)
  })
  it("shows a date range when the event ends on another India day", () => {
    const label = formatEventWhen(istToDate("2026-12-27", "10:00"), istToDate("2026-12-28", "01:00"))
    expect(label).toBe("27 Dec 2026 – 28 Dec 2026")
  })
})

describe("invite details", () => {
  it("leads with the India weekday, even when UTC is still on the day before", () => {
    const label = formatEventInviteWhen(istToDate("2026-12-27", "00:15"), istToDate("2026-12-27", "16:00"))
    expect(label).toMatch(/^Sunday, 27 Dec 2026 · 12:15\sam – 4:00\spm$/)
  })
  it("names the place, or says online or to be announced", () => {
    expect(eventWhere({ mode: "in-person", venue: "JNV Nagpur" })).toBe("JNV Nagpur")
    expect(eventWhere({ mode: "online", venue: null })).toBe("Online")
    expect(eventWhere({ mode: "in-person", venue: null })).toBe("To be announced")
  })
})

const event = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Batch Meetup",
  description: "Join us on campus.\n\nLonger text about the day.",
  startsAt: istToDate("2026-12-27", "10:00"),
  venue: "JNV Nagpur",
  shareImageUrl: null as string | null,
  bannerAlt: null as string | null,
}

describe("eventSummary", () => {
  it("uses the first paragraph of the description", () => {
    expect(eventSummary(event)).toBe("Join us on campus.")
  })
  it("falls back to date and venue when there is no description", () => {
    expect(eventSummary({ ...event, description: null })).toBe("Dec 27, 2026 · JNV Nagpur")
    expect(eventSummary({ ...event, description: "  \n ", venue: null })).toBe("Dec 27, 2026")
  })
  it("shortens a long first paragraph", () => {
    const s = eventSummary({ ...event, description: "word ".repeat(100) })
    expect(s.length).toBeLessThanOrEqual(160)
    expect(s.endsWith("…")).toBe(true)
  })
})

describe("eventMetadata", () => {
  it("uses the event's own title, text and link", () => {
    const m = eventMetadata(event)
    expect(m.title).toBe("Batch Meetup")
    expect(m.description).toBe("Join us on campus.")
    expect(m.openGraph).toMatchObject({ title: "Batch Meetup", url: `https://nnawca.org/events/${event.id}` })
  })
  it("shares the uploaded image with its alt text", () => {
    const m = eventMetadata({ ...event, shareImageUrl: "https://x.supabase.co/a.png", bannerAlt: "Blue trunk" })
    const image = { url: "https://x.supabase.co/a.png", width: 1200, height: 630, alt: "Blue trunk" }
    expect(m.openGraph?.images).toEqual([image])
    expect(m.twitter?.images).toEqual([image])
  })
  it("leaves images unset without an upload, so Next keeps the generated card", () => {
    const m = eventMetadata(event)
    expect(Object.hasOwn(m.openGraph!, "images")).toBe(false)
    expect(Object.hasOwn(m.twitter!, "images")).toBe(false)
  })
})
