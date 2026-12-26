import { describe, it, expect, vi, afterEach } from "vitest"
import { NextRequest } from "next/server"
import { membershipHidden } from "@/config/meet-day"
import { visibleSteps } from "@/lib/onboarding"
import { middleware } from "@/middleware"

const LAST_MINUTE = Date.parse("2026-12-27T23:59:00+05:30")
const NEXT_DAY = Date.parse("2026-12-28T00:00:00+05:30")

afterEach(() => vi.useRealTimers())

describe("membership during the Alumni Meet", () => {
  it("is hidden until midnight India time, then comes back", () => {
    expect(membershipHidden(LAST_MINUTE)).toBe(true)
    expect(membershipHidden(NEXT_DAY)).toBe(false)
  })

  it("leaves the plan step out of profile setup", () => {
    expect(visibleSteps(LAST_MINUTE)).toEqual(["profile", "work", "follow", "intro"])
    expect(visibleSteps(NEXT_DAY)).toContain("plan")
  })

  it("sends membership pages home, and only those", () => {
    vi.useFakeTimers({ now: LAST_MINUTE })
    const to = (path: string) => middleware(new NextRequest(`https://nnawca.org${path}`)).headers.get("location")
    for (const p of ["/membership", "/membership/life", "/upgrade/premium", "/join"]) expect(to(p)).toBe("https://nnawca.org/")
    for (const p of ["/", "/meet", "/joinery", "/events"]) expect(to(p)).toBeNull()
    vi.setSystemTime(NEXT_DAY)
    expect(to("/membership")).toBeNull()
    // Unfinished pages stay hidden after the Meet too.
    for (const p of ["/governance", "/moa", "/sponsorship", "/wall-of-honour"]) expect(to(p)).toBe("https://nnawca.org/")
  })
})
