"use client"

import { useEffect, useRef, useState } from "react"
import type { InviteBatch, InviteStatus } from "@/modules/inauguration/invite"
import { Button, SectionHeader } from "../admin-ui"
import { inviteStatusAction, sendInviteBatchAction, sendInviteTestAction } from "./actions"

const STOPPED: Record<NonNullable<InviteBatch["stopped"]>, string> = {
  closed: "The inauguration is closed, so the link in the email would not work. Open it first.",
  night: "Emails go out between 7 am and 10 pm. Come back in the morning. Nobody gets it twice.",
  busy: "Another tab or admin is sending right now. Wait two minutes, then try again.",
  "mail-server": "The mail server is refusing emails, because of its daily limit or its settings. Try again tomorrow. Nobody gets it twice.",
}

const people = (n: number) => `${n} ${n === 1 ? "member" : "members"}`

/** Emails "The chief guest is you" to every member, a few at a time, while this page is open. */
export function InviteMembers({ open }: { open: boolean }) {
  const [status, setStatus] = useState<InviteStatus | null>(null)
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState(false)
  const stop = useRef(false)

  useEffect(() => {
    inviteStatusAction().then(setStatus).catch(() => setMessage("Could not count the members. Refresh the page."))
  }, [])

  async function test() {
    setBusy(true)
    setMessage("")
    try {
      const { ok, email } = await sendInviteTestAction()
      setMessage(ok ? `Test sent to ${email}. Check the spam folder too.` : "The test did not go out. Check the mail settings.")
    } catch {
      setMessage("The test did not go out. Please try again.")
    }
    setBusy(false)
  }

  async function sendAll() {
    if (!status || !window.confirm(`Email ${people(status.waiting)} now? Emails cannot be taken back.`)) return
    stop.current = false
    setBusy(true)
    setSending(true)
    let sent = 0, failed = 0, after: string | null = null, end = ""
    try {
      do {
        const batch: InviteBatch = await sendInviteBatchAction(after)
        sent += batch.sent
        failed += batch.failed
        after = batch.next
        setMessage(`Sending. ${sent} of ${status.waiting} done. Keep this page open.`)
        if (batch.stopped) { end = STOPPED[batch.stopped]; break }
      } while (after !== null && !stop.current)
      if (!end) end = after === null ? "Finished." : "Stopped. Press send to carry on."
    } catch {
      end = "The connection dropped. Press send to carry on. Nobody gets it twice."
    }
    setMessage(`Sent to ${people(sent)}.${failed ? ` ${failed} failed.` : ""} ${end}`)
    setStatus(await inviteStatusAction().catch(() => null))
    setSending(false)
    setBusy(false)
  }

  return (
    <section className="mt-6 rounded-[5px] border border-gray-200 bg-white p-4">
      <SectionHeader title="Invite all members by email" />
      <p className="text-sm text-gray-700">Sends &ldquo;The chief guest is you&rdquo; with the link to sign the stone. Each member gets it once.</p>
      {status && (
        <p className="mt-3 text-sm font-semibold text-gray-900">
          {people(status.waiting)} to email, {status.sent} already sent.
          <span className="mt-1 block font-normal text-gray-600">
            Left out: {status.optedOut} who turned these emails off or whose address does not work, and {status.unconfirmed} who never confirmed their address.
          </span>
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="ghost" disabled={busy} onClick={test}>Send me a test</Button>
        {sending ? (
          <Button variant="danger" onClick={() => { stop.current = true }}>Stop after this batch</Button>
        ) : (
          <Button disabled={busy || !open || !status?.waiting} onClick={sendAll}>
            {status ? `Send to ${people(status.waiting)}` : "Counting members"}
          </Button>
        )}
      </div>
      {!open && <p className="mt-3 text-sm text-gray-700">{STOPPED.closed}</p>}
      <p role="status" className="mt-3 text-sm text-gray-900 empty:hidden">{message}</p>
    </section>
  )
}
