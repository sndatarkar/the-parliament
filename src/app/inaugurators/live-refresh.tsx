"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** Keeps the stone current while the inauguration is on, for a phone or the hall screen. */
export function LiveRefresh() {
  const router = useRouter()
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 10_000)
    return () => clearInterval(timer)
  }, [router])
  return null
}
