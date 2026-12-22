"use client"

import { useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { startConversationAction } from "@/app/(main)/messages/actions"

/** Opens (or starts) a DM with a member. A conversation's id can't be worked out
 *  from the member, so a plain link won't do: the server has to look it up. */
export function MessageButton({ userId, className, label, children }: {
  userId: string
  className?: string
  /** Accessible name, needed when the button only shows an icon. */
  label?: string
  children: ReactNode
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function open() {
    setBusy(true)
    try {
      const r = await startConversationAction(userId)
      if (r.ok) router.push(`/messages/${r.conversationId}`)
      else alert(r.error)
    } catch {
      alert("Couldn't open the chat. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <button type="button" onClick={open} disabled={busy} aria-label={label} className={`${className ?? ""} disabled:opacity-60`}>
      {children}
    </button>
  )
}
