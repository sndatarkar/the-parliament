import { describe, it, expect } from "vitest"
import { parseOpenAt, stoneNameSchema } from "@/modules/inauguration/service"
import { signupLimitPerHour } from "@/app/api/auth/signup/route"

describe("parseOpenAt", () => {
  it("reads a saved time and treats anything else as not started", () => {
    expect(parseOpenAt({ openAt: "2026-12-27T05:30:00.000Z" })?.toISOString()).toBe("2026-12-27T05:30:00.000Z")
    for (const v of [null, {}, { openAt: null }, { openAt: "soon" }, { openAt: 5 }]) expect(parseOpenAt(v)).toBeNull()
  })
})

describe("stoneNameSchema", () => {
  it("accepts names in any script and tidies spaces", () => {
    expect(stoneNameSchema.parse("  Asha   Rao ")).toBe("Asha Rao")
    for (const n of ["श्रद्धा कुलकर्णी", "D'Souza", "A. P. J. Kalam", "Ravi & Meena"]) expect(stoneNameSchema.safeParse(n).success).toBe(true)
  })

  it("rejects links, numbers, markup, blanks and very long names", () => {
    for (const n of ["", " ", "x", "http://spam.example", "9876543210", "Call 98765", "<b>hi</b>", "a".repeat(41)])
      expect(stoneNameSchema.safeParse(n).success).toBe(false)
  })
})

describe("signupLimitPerHour", () => {
  it("is raised only on the day of the meet, India time", () => {
    expect(signupLimitPerHour(Date.parse("2026-12-26T23:59:59+05:30"))).toBe(5)
    expect(signupLimitPerHour(Date.parse("2026-12-27T00:00:00+05:30"))).toBe(500)
    expect(signupLimitPerHour(Date.parse("2026-12-27T23:59:59+05:30"))).toBe(500)
    expect(signupLimitPerHour(Date.parse("2026-12-28T00:00:00+05:30"))).toBe(5)
  })
})
