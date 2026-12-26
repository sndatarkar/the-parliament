"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { SignupCard } from "@/components/homepage/SignupCard"

const istTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })

export function MeetClient({ open, openAt, startWaiting }: { open: boolean; openAt: string | null; startWaiting: boolean }) {
  const router = useRouter()
  const [waiting, setWaiting] = useState(startWaiting)
  const [email, setEmail] = useState("")

  function wait(registeredEmail = "") {
    if (open) {
      router.push("/inauguration")
      return
    }
    // Phones often reload a sleeping tab; ?wait brings them back here, not to the form.
    window.history.replaceState(null, "", "/meet?wait")
    setEmail(registeredEmail)
    setWaiting(true)
    window.scrollTo(0, 0)
  }

  if (waiting) return <WaitingRoom email={email} openAt={openAt} />

  return (
    <>
      <h2 className="text-xl text-charcoal-800">Register as a member</h2>
      <p className="mb-6 mt-1 text-sm text-gray-600">It takes a minute. Then you can inaugurate the website.</p>
      <SignupCard onDone={wait} />
      <button
        type="button"
        onClick={() => wait()}
        className="mt-4 w-full rounded-[5px] border border-gray-300 py-3.5 text-sm font-bold text-charcoal-800 transition-colors hover:bg-gray-50"
      >
        I am already a member
      </button>
    </>
  )
}

function WaitingRoom({ email, openAt }: { email: string; openAt: string | null }) {
  const router = useRouter()
  const [startsAt, setStartsAt] = useState(openAt)

  useEffect(() => {
    let stopped = false
    async function check() {
      try {
        const res = await fetch("/api/inauguration")
        if (!res.ok || stopped) return
        const data: { open: boolean; openAt: string | null } = await res.json()
        if (data.open) router.push("/inauguration")
        else setStartsAt(data.openAt)
      } catch {
        // Patchy signal in the hall: the next tick tries again.
      }
    }
    const onVisible = () => { if (document.visibilityState === "visible") void check() }
    const timer = setInterval(check, 4000)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      stopped = true
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [router])

  return (
    <section aria-live="polite">
      <h2 className="text-2xl text-charcoal-800">{email ? "You are registered." : "You are in."}</h2>
      <p className="mt-2 text-base text-gray-700">
        {startsAt
          ? `The inauguration starts at ${istTime(startsAt)}. Keep this page open and it will take you there.`
          : "The inauguration has not started yet. Keep this page open and it will take you there."}
      </p>
      <div className="mt-6 flex h-3 overflow-hidden rounded-full" aria-hidden>
        {["bg-house-aravali", "bg-house-nilgiri", "bg-house-shiwalik", "bg-house-udaigiri", "bg-house-indira", "bg-house-laxmi"].map((c, i) => (
          <span key={c} className={`flex-1 animate-pulse ${c}`} style={{ animationDelay: `${i * 0.25}s` }} />
        ))}
      </div>
      {email && (
        <p className="mt-6 rounded-[5px] bg-brand-50 p-4 text-sm text-charcoal-800">
          We sent a code to {email}. You need it before your first login, not for the inauguration.{" "}
          <Link href={`/auth/verify?email=${encodeURIComponent(email)}`} target="_blank" className="font-bold text-brand-700 underline">
            Enter the code
          </Link>
        </p>
      )}
      <Link href="/meet?register" prefetch={false} className="mt-6 inline-block py-2 text-sm font-bold text-brand-700 underline">
        Register someone else
      </Link>
    </section>
  )
}
