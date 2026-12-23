import { describe, it, expect } from "vitest"
import { adminCreateEventSchema } from "@/app/admin/events/create-schema"
import { resolveEventImage } from "@/lib/r2"

const base = {
  title: "Batch Meetup", date: "2026-12-27", time: "10:00", durationMinutes: 120,
  isPaid: false, mode: "offline" as const, visibility: "public" as const,
}

describe("adminCreateEventSchema", () => {
  it("accepts a free event with no images", () => {
    expect(adminCreateEventSchema.safeParse(base).success).toBe(true)
  })
  it("rejects a paid event without a price", () => {
    expect(adminCreateEventSchema.safeParse({ ...base, isPaid: true }).success).toBe(false)
    expect(adminCreateEventSchema.safeParse({ ...base, isPaid: true, priceRupees: 0 }).success).toBe(false)
  })
  it("keeps the price of a paid event", () => {
    expect(adminCreateEventSchema.parse({ ...base, isPaid: true, priceRupees: 500 }).priceRupees).toBe(500)
  })
  it("drops a leftover price when the event is free", () => {
    expect(adminCreateEventSchema.parse({ ...base, priceRupees: 500 }).priceRupees).toBe(0)
  })
  it("rejects a fractional, negative or oversized price", () => {
    for (const priceRupees of [10.5, -1, 200000]) {
      expect(adminCreateEventSchema.safeParse({ ...base, isPaid: true, priceRupees }).success).toBe(false)
    }
  })
  it("rejects alt text longer than its column", () => {
    expect(adminCreateEventSchema.safeParse({ ...base, bannerAlt: "x".repeat(301) }).success).toBe(false)
  })
})

describe("resolveEventImage", () => {
  it("rejects a key outside the admin's own events folder", async () => {
    await expect(resolveEventImage("me", "events/someone-else/a.png")).rejects.toThrow("Invalid image reference")
    await expect(resolveEventImage("me", "verification/me/a.pdf")).rejects.toThrow("Invalid image reference")
  })
})
