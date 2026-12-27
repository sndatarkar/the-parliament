import { describe, it, expect } from "vitest"
import "./guard"
import { prisma } from "@/lib/prisma"
import { addStone, getWall, hideStone, listInaugurators } from "@/modules/inauguration/service"

describe("getWall", () => {
  it("shows every name exactly as signed, in the reverse of the signing order", async () => {
    await prisma.inaugurationStone.deleteMany()
    const signed = ["Asha N Rao", "RAVI GUPTA", "meena patil", "श्रद्धा कुलकर्णी"]
    const start = Date.now() - 100_000
    await prisma.inaugurationStone.createMany({
      // Two people per second, so ties in time are covered as well.
      data: Array.from({ length: 80 }, (_, i) => ({ name: signed[i % 4], createdAt: new Date(start + Math.floor(i / 2) * 1000) })),
    })

    const wall = await getWall()
    expect(wall.count).toBe(80)
    expect(wall.stones).toEqual((await listInaugurators()).reverse())

    const last = await addStone("Asha Rao")
    expect(last.number).toBe(81)
    expect((await getWall()).stones[0]).toEqual({ id: last.id, name: "Asha Rao" })

    await hideStone(last.id)
    expect((await getWall()).count).toBe(80)
  })
})
