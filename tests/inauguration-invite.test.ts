import { describe, expect, it } from "vitest"
import { addressesIn, dayAllowance } from "@/modules/inauguration/invite"

const at = (iso: string) => new Date(iso)
const many = (n: number, iso: string) => Array.from({ length: n }, () => at(iso))

describe("dayAllowance", () => {
  const now = at("2026-12-30T10:00:00+05:30")
  it("starts at 50 and grows only with days on which something was sent", () => {
    expect(dayAllowance([], now)).toEqual({ dayLimit: 50, leftToday: 50 })
    expect(dayAllowance(many(50, "2026-12-20T10:00:00+05:30"), now)).toEqual({ dayLimit: 100, leftToday: 100 })
    const week = ["23", "24", "25", "26", "27", "28"].map((d) => at(`2026-12-${d}T10:00:00+05:30`))
    expect(dayAllowance(week, now).dayLimit).toBe(400)
  })
  it("counts today by India time and never goes below zero", () => {
    expect(dayAllowance(many(20, "2026-12-30T00:05:00+05:30"), now)).toEqual({ dayLimit: 50, leftToday: 30 })
    expect(dayAllowance(many(5, "2026-12-29T23:55:00+05:30"), now)).toEqual({ dayLimit: 100, leftToday: 100 })
    expect(dayAllowance(many(80, "2026-12-30T08:00:00+05:30"), now).leftToday).toBe(0)
  })
})

describe("addressesIn", () => {
  it("finds each address once in a list or a pasted email", () => {
    expect(addressesIn("A@x.com, b@y.co.in;a@x.com\n<c.d+e@z.org>.")).toEqual(["a@x.com", "b@y.co.in", "c.d+e@z.org"])
    expect(addressesIn("nothing here @ all")).toEqual([])
  })
})
