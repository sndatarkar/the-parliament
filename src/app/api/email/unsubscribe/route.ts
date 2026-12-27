import { NextRequest, NextResponse } from "next/server"
import { consumeUnsubscribeToken, setOptOut } from "@/modules/email/service"

export async function GET(req: NextRequest) {
  const token = new URL(req.url).searchParams.get("token")
  if (!token) return NextResponse.json({ error: "Missing token" }, { status: 400 })
  const result = await consumeUnsubscribeToken(token)
  if (!result) return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 })
  await setOptOut(result.userId, result.category)
  return NextResponse.redirect(new URL("/settings/email?unsubscribed=" + result.category, req.url))
}

// Gmail and other mail apps call this from their own unsubscribe button. They need a
// plain 200, not a redirect (RFC 8058).
export async function POST(req: NextRequest) {
  const res = await GET(req)
  return res.status >= 400 ? res : NextResponse.json({ ok: true })
}
