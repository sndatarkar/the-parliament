import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// A broken Redis must cost a page little time and never leak into the result.
describe("redis client fails fast", () => {
  let server: Server | undefined

  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "x")
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => {
    server?.closeAllConnections()
    server?.close()
    server = undefined
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  async function listen(handler: Parameters<typeof createServer>[1]) {
    server = createServer(handler as never)
    await new Promise<void>((r) => server!.listen(0, "127.0.0.1", r))
    vi.stubEnv("UPSTASH_REDIS_REST_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`)
  }

  it("retries a dropped connection once, then throws", async () => {
    let hits = 0
    await listen((req) => {
      hits++
      req.socket.destroy()
    })
    const { redis } = await import("@/lib/redis")
    await expect(redis.get("k")).rejects.toThrow()
    expect(hits).toBe(2)
  })

  it("times out a hanging server and falls back to the fetcher", async () => {
    await listen(() => {}) // accepts, never answers
    const { cached } = await import("@/lib/redis")
    const start = Date.now()
    await expect(cached("k", 60, async () => "from-db")).resolves.toBe("from-db")
    expect(Date.now() - start).toBeLessThan(4500) // get + set, 1.5s each
  }, 10_000)
})
