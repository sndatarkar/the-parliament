"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Scissors } from "lucide-react"
import { LogoMark } from "@/components/shared/Logo"
import { HOUSE_COLORS, HouseConfetti } from "./house-confetti"

type Stone = { id: string; name: string; number?: number }
type Wall = { count: number; stones: Stone[] }

// Polished black granite with gold lettering, like the plaque at any school inauguration.
const GRANITE = "bg-[linear-gradient(135deg,#2b2b31,#141417_45%,#26262c)] text-[#f0c75e]"

export function InaugurationClient({ initialWall }: { initialWall: Wall }) {
  const [cut, setCut] = useState(false)
  const [bursts, setBursts] = useState(0)
  const [mine, setMine] = useState<Stone | null>(null)
  const [wall, setWall] = useState(initialWall)

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch("/api/inauguration")
        if (res.ok) setWall(await res.json())
      } catch {
        // Patchy signal: the next tick tries again.
      }
    }, 6000)
    return () => clearInterval(timer)
  }, [])

  const listed = mine !== null && wall.stones.some((s) => s.id === mine.id)
  const stones = mine && !listed ? [mine, ...wall.stones] : wall.stones
  const count = wall.count + (mine && !listed ? 1 : 0)

  return (
    <main className="min-h-[100dvh] overflow-x-hidden bg-brand-50">
      {bursts > 0 && <HouseConfetti key={bursts} />}
      <div className="mx-auto max-w-2xl px-5 pb-14 pt-6">
        <p className="flex items-center gap-2 font-heading text-lg font-extrabold text-charcoal-800">
          <LogoMark className="h-8 w-8" /> NNAWCA
        </p>

        {!cut ? (
          <Ribbon onSnip={() => setBursts(1)} onCut={() => setCut(true)} />
        ) : (
          <Plaque mine={mine} onAdded={(s) => { setMine(s); setBursts((n) => n + 1) }} />
        )}

        <section className="mt-12">
          <h2 className="text-xl text-charcoal-800">The wall of names</h2>
          <p aria-live="polite" className="mt-1 text-sm text-gray-700">
            {count === 0 ? "No names yet. Yours can be the first." : `${count} ${count === 1 ? "person has" : "people have"} inaugurated nnawca.org.`}
          </p>
          <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {stones.map((s) => (
              <li
                key={s.id}
                className={`flex min-h-16 items-center justify-center rounded-[5px] px-3 py-2.5 text-center font-heading text-sm font-bold [overflow-wrap:anywhere] ${GRANITE} ${s.id === mine?.id ? "ring-4 ring-brand" : ""}`}
              >
                {s.name}
              </li>
            ))}
          </ul>
          {count > 0 && (
            <Link href="/inaugurators" className="mt-5 inline-block py-2 text-sm font-bold text-brand-700 underline">
              See every inaugurator on one stone
            </Link>
          )}
        </section>
      </div>
    </main>
  )
}

function Ribbon({ onSnip, onCut }: { onSnip: () => void; onCut: () => void }) {
  const [falling, setFalling] = useState(false)

  function cut() {
    if (falling) return
    setFalling(true)
    onSnip()
    setTimeout(onCut, 1100)
  }

  const half = "absolute top-1/2 w-[52%] transition-all duration-[900ms] ease-in"
  const stripes = HOUSE_COLORS.map((c) => <span key={c} className="block h-2.5" style={{ backgroundColor: c }} />)

  return (
    <section className="mt-8 text-center">
      <h1 className="text-4xl leading-tight text-charcoal-800">Today&rsquo;s chief guest is you.</h1>
      <div className="relative -mx-5 mt-7 h-52 overflow-hidden bg-white" aria-hidden>
        <p className="pt-7 font-heading text-4xl font-extrabold text-brand-600">nnawca.org</p>
        <div className={`${half} left-0 origin-left ${falling ? "translate-y-24 rotate-[28deg] opacity-0" : ""}`}>{stripes}</div>
        <div className={`${half} right-0 origin-right ${falling ? "translate-y-24 -rotate-[28deg] opacity-0" : ""}`}>{stripes}</div>
        <svg
          viewBox="0 0 120 90"
          className={`absolute left-1/2 top-1/2 h-28 w-36 -translate-x-1/2 -translate-y-[1.6rem] transition-all duration-[900ms] ease-in ${falling ? "translate-y-40 opacity-0" : ""}`}
        >
          {/* One tail per house, then the two loops and the knot. */}
          {HOUSE_COLORS.map((c, i) => (
            <path key={c} d="M55 36h10l3 48-8-5-8 5z" fill={c} transform={`rotate(${50 - i * 20} 60 36)`} />
          ))}
          <path d="M60 34C40 4 6 4 8 32s34 26 52 4z" fill="#e8503a" />
          <path d="M60 34c20-30 54-30 52-2s-34 26-52 4z" fill="#e75480" />
          <circle cx="60" cy="35" r="10" fill="#ffe135" />
        </svg>
      </div>
      <button
        type="button"
        onClick={cut}
        disabled={falling}
        className="mt-7 inline-flex w-full items-center justify-center gap-3 rounded-[5px] bg-brand-600 px-6 py-4 text-lg font-bold text-white shadow-md transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40 sm:w-auto"
      >
        <Scissors size={22} aria-hidden /> Cut the ribbon
      </button>
    </section>
  )
}

function Plaque({ mine, onAdded }: { mine: Stone | null; onAdded: (s: Stone) => void }) {
  const [name, setName] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSaving(true)
    try {
      const res = await fetch("/api/inauguration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      })
      const data = await res.json()
      if (res.ok) onAdded(data.stone)
      else setError(data.error ?? "That did not work. Please try again.")
    } catch {
      setError("No connection. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mt-8">
      <h1 className="text-center text-3xl leading-tight text-charcoal-800">
        {mine ? "You inaugurated nnawca.org." : "It is open. Now sign the stone."}
      </h1>
      <div className={`mt-6 rounded-[5px] border-4 border-[#8a6d1f] px-5 py-8 text-center shadow-lg ${GRANITE}`}>
        <p className="font-heading text-2xl font-extrabold">nnawca.org</p>
        <p className="mt-3 text-sm">was inaugurated by</p>
        {mine ? (
          <>
            <p className="mt-2 font-heading text-4xl font-extrabold leading-tight text-white [overflow-wrap:anywhere]">{mine.name}</p>
            {mine.number && <p className="mt-3 text-base font-bold">Inaugurator no. {mine.number}</p>}
          </>
        ) : (
          <form onSubmit={submit} className="mx-auto mt-3 max-w-sm">
            <label htmlFor="stone-name" className="sr-only">Your name</label>
            <input
              id="stone-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              required
              autoComplete="name"
              placeholder="Write your name"
              aria-invalid={error !== ""}
              aria-describedby="stone-error"
              className="w-full rounded-[5px] border-2 border-[#f0c75e] bg-black/40 px-4 py-3.5 text-center text-xl font-bold text-white outline-none placeholder:font-medium placeholder:text-gray-300 focus:ring-4 focus:ring-[#f0c75e]/40"
            />
            <p id="stone-error" role="alert" className="mt-2 text-sm font-semibold text-red-300 empty:hidden">{error}</p>
            <button
              type="submit"
              disabled={saving}
              className="mt-3 w-full rounded-[5px] bg-[#f0c75e] py-3.5 text-base font-bold text-black transition-colors hover:bg-[#ffdb7a] disabled:opacity-60"
            >
              {saving ? "Carving your name" : "Put my name on the stone"}
            </button>
          </form>
        )}
        <p className="mt-5 text-sm">Alumni Meet 2026, JNV Navegaon Khairi</p>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {mine && (
          <Link href={mine.number ? `/inaugurators?n=${mine.number}#n${mine.number}` : "/inaugurators"} className="rounded-[5px] bg-[#f0c75e] py-3.5 text-center text-sm font-bold text-black transition-colors hover:bg-[#ffdb7a] sm:col-span-2">
            See your name on the stone
          </Link>
        )}
        <Link href="/" className="rounded-[5px] bg-brand-600 py-3.5 text-center text-sm font-bold text-white transition-colors hover:bg-brand-700">
          Enter nnawca.org
        </Link>
        <Link href="/meet?register" className="rounded-[5px] border border-brand-600 bg-white py-3.5 text-center text-sm font-bold text-brand-700 transition-colors hover:bg-brand-50">
          Not a member yet? Register
        </Link>
      </div>
    </section>
  )
}
