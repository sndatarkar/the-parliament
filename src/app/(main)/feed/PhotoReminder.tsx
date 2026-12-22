"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Camera, X } from "lucide-react"
import { resizeImage } from "@/lib/resize-image"

const KEY = "photo-reminder-snoozed-until"
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000

/**
 * Feed nudge for members still on a default avatar. Uploads in place, so adding a
 * photo is one tap + pick. Closing it snoozes for two weeks on this browser; the
 * server stops rendering it once a real photo is saved.
 */
export function PhotoReminder({ avatar }: { avatar: string }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  // Hidden until localStorage is read, so a snoozed reminder never flashes.
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    let until = 0
    try { until = Number(localStorage.getItem(KEY)) || 0 } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of browser-only state
    setShow(Date.now() > until)
  }, [])

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = "" // let the same file be picked again after an error
    if (!file) return
    setError("")
    setBusy(true)
    try {
      const body = new FormData()
      body.append("file", await resizeImage(file)) // phone photos exceed the upload limit
      const res = await fetch("/api/profile/photo", { method: "POST", body })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d.error ?? "That photo didn't upload. Try again.")
      }
      setShow(false)
      router.refresh()
    } catch (err) {
      // fetch rejects with a TypeError when offline; everything else carries a readable message.
      setError(err instanceof TypeError ? "Couldn't connect. Check your internet and try again." : (err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function snooze() {
    try { localStorage.setItem(KEY, String(Date.now() + SNOOZE_MS)) } catch {}
    setShow(false)
  }

  if (!show) return null
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[5px] border border-gray-200 bg-white p-3">
      <Image src={avatar} alt="" width={48} height={48} className="h-12 w-12 flex-shrink-0 rounded-[4px] object-cover" />
      <p className="min-w-0 flex-1 text-sm font-semibold text-gray-900">Help your batchmates recognise you</p>
      <button
        type="button"
        onClick={snooze}
        aria-label="Hide photo reminder for two weeks"
        className="-mr-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[3px] text-gray-500 hover:bg-gray-100 hover:text-gray-700 sm:order-last"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="inline-flex min-h-10 w-full flex-shrink-0 items-center justify-center gap-1.5 rounded-[3px] bg-brand-600 px-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60 sm:w-auto"
      >
        <Camera className="h-4 w-4" aria-hidden />
        {busy ? "Uploading…" : "Add your photo"}
      </button>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Choose a profile photo" onChange={onPick} className="hidden" />
      {error && <p role="alert" className="order-last w-full text-xs text-red-600">{error}</p>}
    </div>
  )
}
