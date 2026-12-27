"use client"

import { useEffect, useState } from "react"
import type { DeadAddress } from "@/modules/inauguration/invite"
import { Button } from "../admin-ui"
import { addDeadAddressesAction, listDeadAddressesAction, removeDeadAddressAction } from "./actions"

/** Addresses the site must never email again, because mail to them bounces. */
export function DeadAddresses({ disabled, onChange }: { disabled: boolean; onChange: () => Promise<void> }) {
  const [list, setList] = useState<DeadAddress[]>([])
  const [text, setText] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    listDeadAddressesAction().then(setList).catch(() => setMessage("Could not load the list. Refresh the page."))
  }, [])

  async function run(action: () => Promise<string>) {
    setBusy(true)
    setMessage("")
    try {
      setMessage(await action())
      setList(await listDeadAddressesAction())
      await onChange()
    } catch {
      setMessage("That did not save. Please try again.")
    }
    setBusy(false)
  }

  const add = () => run(async () => {
    const { added, ignored } = await addDeadAddressesAction(text)
    setText("")
    return `${added} ${added === 1 ? "address" : "addresses"} will not be emailed again.${ignored.length ? ` Ignored, because no member uses them: ${ignored.slice(0, 10).join(", ")}${ignored.length > 10 ? " and more" : ""}.` : ""}`
  })

  return (
    <div className="mt-5 border-t border-gray-200 pt-4">
      <label htmlFor="dead-addresses" className="text-sm font-semibold text-gray-900">Dead addresses</label>
      <p id="dead-help" className="mt-1 text-sm text-gray-700">
        Paste addresses from &ldquo;Delivery failed&rdquo; emails, or the whole emails. The site stops sending them anything, password resets included.
      </p>
      <textarea
        id="dead-addresses"
        aria-describedby="dead-help"
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="mt-2 block w-full rounded-[3px] border border-gray-300 bg-white p-2 text-sm text-gray-900"
      />
      <Button className="mt-2" variant="ghost" disabled={disabled || busy || !text.includes("@")} onClick={add}>Stop emailing these</Button>
      <p role="status" className="mt-2 text-sm text-gray-900 [overflow-wrap:anywhere] empty:hidden">{message}</p>
      {list.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-medium text-gray-900">Show the list ({list.length})</summary>
          <ul className="mt-2 max-h-72 divide-y divide-gray-100 overflow-y-auto">
            {list.map((d) => (
              <li key={d.emailAddress} className="flex items-center justify-between gap-3 py-1.5">
                <span className="min-w-0 text-gray-900 [overflow-wrap:anywhere]">{d.emailAddress}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={disabled || busy}
                  aria-label={`Email ${d.emailAddress} again`}
                  onClick={() => run(async () => { await removeDeadAddressAction(d.emailAddress); return `${d.emailAddress} can be emailed again.` })}
                >
                  Email again
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
