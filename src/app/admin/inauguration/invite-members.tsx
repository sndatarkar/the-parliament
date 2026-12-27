"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { InviteBatch, InviteStatus } from "@/modules/inauguration/invite"
import { Button, SectionHeader } from "../admin-ui"
import { inviteStatusAction, sendInviteBatchAction, sendInviteTestAction } from "./actions"
import { DeadAddresses } from "./dead-addresses"

const STOPPED: Record<NonNullable<InviteBatch["stopped"]>, string> = {
  closed: "The inauguration is closed, so the link in the email would not work. Open it first.",
  night: "Emails go out between 7 am and 10 pm. Come back in the morning. Nobody gets it twice.",
  busy: "Another tab or admin is sending right now. Wait two minutes, then try again.",
  today: "Today's limit is reached. Come back tomorrow for the next group.",
  "mail-server": "The mail server is refusing emails, because of its daily limit or its settings. Try again tomorrow. Nobody gets it twice.",
}

const people = (n: number) => `${n} ${n === 1 ? "member" : "members"}`

/** Emails "The chief guest is you" to members, a limited number each day, while this page is open. */
export function InviteMembers({ open }: { open: boolean }) {
  const [status, setStatus] = useState<InviteStatus | null>(null)
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState(false)
  const stop = useRef(false)

  const refresh = useCallback(async () => {
    try {
      setStatus(await inviteStatusAction())
    } catch {
      setMessage("Could not count the members. Refresh the page.")
    }
  }, [])
  // eslint-disable-next-line react-hooks/set-state-in-effect -- sets state only after the server answers
  useEffect(() => { void refresh() }, [refresh])

  const now = status ? Math.min(status.waiting, status.leftToday) : 0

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

  async function send() {
    if (!window.confirm(`Email ${people(now)} now? Emails cannot be taken back.`)) return
    stop.current = false
    setBusy(true)
    setSending(true)
    let sent = 0, failed = 0, run: string | null = null, end = ""
    try {
      do {
        const batch: InviteBatch = await sendInviteBatchAction(run)
        sent += batch.sent
        failed += batch.failed
        run = batch.next
        setMessage(`Sending. ${sent} of ${now} done. Keep this page open.`)
        if (batch.stopped) end = STOPPED[batch.stopped]
      } while (run !== null && !stop.current)
      if (!end) end = run === null ? "Finished. Everyone has it." : "Stopped. Press send to carry on."
    } catch {
      end = "The connection dropped. Press send to carry on. Nobody gets it twice."
    }
    setMessage(`Sent to ${people(sent)}.${failed ? ` ${failed} failed.` : ""} ${end}`)
    await refresh()
    setSending(false)
    setBusy(false)
  }

  return (
    <section className="mt-6 rounded-[5px] border border-gray-200 bg-white p-4">
      <SectionHeader title="Invite all members by email" />
      <p className="text-sm text-gray-700">
        Sends &ldquo;The chief guest is you&rdquo; with the link to sign the stone. Each member gets it once. A few go out each day, recently active members first, so our emails stay out of spam.
      </p>
      {status && (
        <div className="mt-3 text-sm text-gray-600">
          <p className="font-semibold text-gray-900">{people(status.waiting)} to email, {status.sent} already sent.</p>
          <p className="mt-1">Today&rsquo;s limit is {status.dayLimit}, with {status.leftToday} left. It goes up each day you send.</p>
          <p className="mt-1">
            Left out: {status.optedOut} who turned these emails off, {status.dead} with a dead address, and {status.unconfirmed} who never confirmed their address.
          </p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="ghost" disabled={busy} onClick={test}>Send me a test</Button>
        {sending ? (
          <Button variant="danger" onClick={() => { stop.current = true }}>Stop after this batch</Button>
        ) : (
          <Button disabled={busy || !open || now === 0} onClick={send}>
            {!status ? "Counting members" : now > 0 ? `Send to ${people(now)} today` : status.waiting > 0 ? "Done for today" : "Everyone has it"}
          </Button>
        )}
      </div>
      {!open && <p className="mt-3 text-sm text-gray-700">{STOPPED.closed}</p>}
      <p role="status" className="mt-3 text-sm text-gray-900 empty:hidden">{message}</p>
      <DeadAddresses disabled={busy} onChange={refresh} />
    </section>
  )
}
