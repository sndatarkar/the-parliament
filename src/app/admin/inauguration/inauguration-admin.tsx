"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Button, EmptyState, PageHeader, SectionHeader } from "../admin-ui"
import { hideStoneAction, setInaugurationAction } from "./actions"
import { InviteMembers } from "./invite-members"

type Props = {
  open: boolean
  openAt: string | null
  wall: { count: number; stones: { id: string; name: string }[] }
}

const ist = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })

export function InaugurationAdmin({ open, openAt, wall }: Props) {
  const router = useRouter()
  const [at, setAt] = useState("2026-12-27T11:00")
  const [error, setError] = useState("")
  const [pending, start] = useTransition()

  function run(action: () => Promise<void>) {
    setError("")
    start(async () => {
      try {
        await action()
        router.refresh()
      } catch {
        setError("That did not save. Please try again.")
      }
    })
  }

  const status = open
    ? "Open. Every scan goes to the inauguration page."
    : openAt
      ? `Opens by itself on ${ist(openAt)} (India time). Until then scans show the registration form.`
      : "Not started. Scans show the registration form."

  return (
    <div>
      <PageHeader
        title="Inauguration"
        description="Controls the link on the Alumni Meet cards, nnawca.org/meet."
        actions={<Button variant="ghost" onClick={() => router.refresh()}>Refresh</Button>}
      />

      <section className="rounded-[5px] border border-gray-200 bg-white p-4">
        <p role="status" className="text-sm font-semibold text-gray-900">{status}</p>
        {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}
        {open || openAt ? (
          <Button
            className="mt-4"
            variant="ghost"
            disabled={pending}
            onClick={() => {
              if (window.confirm("Go back to the registration form? The inauguration page closes for everyone.")) run(() => setInaugurationAction({ mode: "close" }))
            }}
          >
            {open ? "Close and show the form again" : "Cancel the timer"}
          </Button>
        ) : null}
        {!open && (
          <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end">
            <Button
              disabled={pending}
              onClick={() => {
                if (window.confirm("Start the inauguration now? Waiting phones move within a few seconds.")) run(() => setInaugurationAction({ mode: "now" }))
              }}
            >
              Start now
            </Button>
            <div className="flex flex-wrap items-end gap-2">
              <label className="text-xs font-medium text-gray-700">
                Or start by itself at (India time)
                <input
                  type="datetime-local"
                  value={at}
                  onChange={(e) => setAt(e.target.value)}
                  className="mt-1 block h-9 rounded-[3px] border border-gray-300 bg-white px-2 text-sm text-gray-900"
                />
              </label>
              <Button variant="ghost" disabled={pending || !at} onClick={() => run(() => setInaugurationAction({ mode: "at", at }))}>
                Set timer
              </Button>
            </div>
          </div>
        )}
      </section>

      <InviteMembers open={open} />

      <section className="mt-6 rounded-[5px] border border-gray-200 bg-white p-4">
        <SectionHeader
          title={`Name stones (${wall.count})`}
          action={<a href="/inaugurators" target="_blank" className="text-xs font-medium text-blue-600 hover:underline">Open the Inaugurators page</a>}
        />
        {wall.stones.length === 0 ? (
          <EmptyState title="No names yet" description="Names appear here as people sign the stone." />
        ) : (
          <ul className="divide-y divide-gray-100">
            {wall.stones.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 text-sm text-gray-900 [overflow-wrap:anywhere]">{s.name}</span>
                <Button size="sm" variant="ghost" disabled={pending} aria-label={`Remove ${s.name}`} onClick={() => run(() => hideStoneAction(s.id))}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        {wall.count > wall.stones.length && <p className="mt-3 text-xs text-gray-600">Showing the latest {wall.stones.length}.</p>}
      </section>
    </div>
  )
}
