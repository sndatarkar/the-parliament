import { describe, it, expect, beforeAll } from "vitest"
import { buildMailPayload } from "@/modules/email/service"

beforeAll(() => {
  process.env.AUTH_URL = "https://nnawca.org"
})

describe("buildMailPayload", () => {
  const base = { toAddress: "a@b.com", subject: "Hi", text: "t", html: "<p>t</p>" }

  it("uses the category From address", () => {
    expect(buildMailPayload({ ...base, category: "transactional" }).from).toContain("admin@nnawca.org")
    expect(buildMailPayload({ ...base, category: "engagement" }).from).toContain("admin@nnawca.org")
  })

  it("omits List-Unsubscribe on transactional mail (unblockable)", () => {
    expect(buildMailPayload({ ...base, category: "transactional" }).headers).toBeUndefined()
  })

  it("adds one-click List-Unsubscribe with the token on non-transactional mail", () => {
    const h = buildMailPayload({ ...base, category: "digest", unsubscribeToken: "tok123" }).headers
    expect(h?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click")
    expect(h?.["List-Unsubscribe"]).toContain("token=tok123")
    expect(h?.["List-Unsubscribe"]).toContain("https://nnawca.org/api/email/unsubscribe")
  })

  it("does not promise one-click unsubscribe without a token", () => {
    const h = buildMailPayload({ ...base, category: "digest" }).headers
    expect(h?.["List-Unsubscribe-Post"]).toBeUndefined()
    expect(h?.["List-Unsubscribe"]).toBe("<mailto:admin@nnawca.org?subject=unsubscribe-digest>")
  })

  it("carries subject/text/html through unchanged", () => {
    const p = buildMailPayload({ ...base, category: "reminder" })
    expect(p.subject).toBe("Hi")
    expect(p.text).toBe("t")
    expect(p.html).toBe("<p>t</p>")
  })
})
