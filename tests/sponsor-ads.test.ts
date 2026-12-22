import { describe, it, expect } from "vitest"
import { emailShell } from "@/lib/email-layout"
import { RAJMUDRA_AD, SHUBHAM_DATARKAR_AD, sponsorHref } from "@/config/sponsor-ads"
import { isKnownAdId, adCatalog } from "@/config/ad-tracking"
import {
  injectEmailSponsor,
  isSponsoredEmailCategory,
  EMAIL_FOOTER_ANCHOR,
} from "@/modules/email/sponsor-footer"

describe("sponsorHref", () => {
  it("links to the advertiser with source + campaign + per-placement medium", () => {
    const url = sponsorHref("email")
    expect(url.startsWith(SHUBHAM_DATARKAR_AD.baseUrl)).toBe(true)
    expect(url).toContain("utm_source=nnawca")
    expect(url).toContain("utm_medium=email")
    expect(url).toContain("utm_campaign=alumni_sponsor")
  })
  it("varies the medium by placement", () => {
    expect(sponsorHref("alerts")).toContain("utm_medium=alerts")
    expect(sponsorHref("email")).not.toContain("utm_medium=alerts")
  })
})

describe("tracking registration", () => {
  it("whitelists the sponsor ad id (so its beacons validate)", () => {
    expect(isKnownAdId(SHUBHAM_DATARKAR_AD.id)).toBe(true)
  })
  it("gives the email slot to Rajmudra and the alerts slot to Shubham Datarkar", () => {
    const slots = (id: string) => adCatalog().filter((c) => c.adId === id).map((c) => c.placement)
    expect(isKnownAdId(RAJMUDRA_AD.id)).toBe(true)
    expect(slots(RAJMUDRA_AD.id)).toEqual(["email"])
    expect(slots(SHUBHAM_DATARKAR_AD.id)).toEqual(["alerts"])
    expect(slots("rajmudra")).toEqual(["sidebar"])
  })
})

describe("isSponsoredEmailCategory", () => {
  it("is true for promotional-friendly categories", () => {
    for (const c of ["lifecycle", "reminder", "wish", "engagement", "digest", "marketing"]) {
      expect(isSponsoredEmailCategory(c)).toBe(true)
    }
  })
  it("is false for transactional, admin, and institutional mail", () => {
    for (const c of ["transactional", "admin", "institutional", "unknown"]) {
      expect(isSponsoredEmailCategory(c)).toBe(false)
    }
  })
})

describe("injectEmailSponsor", () => {
  const body = `<h1>Hi</h1>${EMAIL_FOOTER_ANCHOR}<footer>NNAWCA</footer>`

  it("inserts the sponsor strip before the footer for eligible mail", () => {
    const out = injectEmailSponsor(body, "digest")
    expect(out).not.toBe(body)
    expect(out).toContain("Sponsored")
    expect(out).toContain("Rajmudra Media")
    // strip must land BEFORE the footer anchor, not after
    expect(out.indexOf("Rajmudra Media")).toBeLessThan(out.indexOf(EMAIL_FOOTER_ANCHOR))
  })

  it("leaves transactional mail completely untouched (receipts/auth stay ad-free)", () => {
    expect(injectEmailSponsor(body, "transactional")).toBe(body)
    expect(injectEmailSponsor(body, "admin")).toBe(body)
  })

  it("is a no-op when the footer anchor is absent (non-emailShell body)", () => {
    const plain = "<p>no shell here</p>"
    expect(injectEmailSponsor(plain, "digest")).toBe(plain)
  })

  it("shows Rajmudra once: the full block replaces the small credit", () => {
    const shell = emailShell({ accent: "blue", pill: "P", eyebrow: "E", heading: "H", body: "" })
    expect(shell).toContain("Website &amp; email by")
    const out = injectEmailSponsor(shell, "digest")
    expect(out).not.toContain("Website &amp; email by")
    expect(out).toContain("rajmudra-email.png")
  })

  it("inserts the strip exactly once", () => {
    const out = injectEmailSponsor(body, "reminder")
    expect(out.split(RAJMUDRA_AD.cta).length - 1).toBe(1)
  })
})
