import { NextRequest, NextResponse } from "next/server"
import { rateLimitOk } from "@/lib/rate-limit"
import { addStone, getInauguration, getWall, stoneNameSchema } from "@/modules/inauguration/service"

// Polled by every waiting phone. The CDN answers for 2 seconds at a time, so a full
// hall costs the database one read every couple of seconds.
export async function GET() {
  const { open, openAt } = await getInauguration()
  const wall = open ? await getWall() : { count: 0, stones: [] }
  return NextResponse.json(
    { open, openAt, ...wall },
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=2" } },
  )
}

export async function POST(req: NextRequest) {
  const { open } = await getInauguration()
  if (!open) return NextResponse.json({ error: "The inauguration has not started yet." }, { status: 403 })

  // Generous on purpose: the whole hall may share one IP address.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown"
  if (!(await rateLimitOk({ bucket: "inauguration.stone.ip", identifier: ip, limit: 1000, windowSec: 600 }))) {
    return NextResponse.json({ error: "Too many names at once. Please try again in a minute." }, { status: 429 })
  }

  const body = await req.json().catch(() => null)
  const name = stoneNameSchema.safeParse(body?.name)
  if (!name.success) {
    return NextResponse.json({ error: name.error.issues[0]?.message ?? "Please write your name" }, { status: 400 })
  }
  return NextResponse.json({ stone: await addStone(name.data) }, { status: 201 })
}
