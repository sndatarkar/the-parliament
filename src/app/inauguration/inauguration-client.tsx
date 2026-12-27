"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { LogoMark } from "@/components/shared/Logo"
import { HouseConfetti } from "./house-confetti"
import { RibbonCut } from "./ribbon-cut"
import css from "./stone.module.css"

type Stone = { id: string; name: string; number?: number }
type Wall = { count: number; stones: Stone[] }

const LETTERING = `${css.engraved} font-(family-name:--font-stone)`
const FOCUS = "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/70"

export function InaugurationClient({ initialWall }: { initialWall: Wall }) {
  const [cut, setCut] = useState(false)
  const [ribbonGone, setRibbonGone] = useState(false)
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
    <main className="min-h-[100dvh] overflow-x-clip bg-brand-50 px-3 pb-14 pt-6 sm:px-6">
      {bursts > 0 && <HouseConfetti key={bursts} />}
      <div className="mx-auto max-w-4xl">
        <p className="flex items-center justify-center gap-2 font-heading text-lg font-extrabold text-charcoal-800">
          <LogoMark className="h-8 w-8" /> NNAWCA
        </p>
        <h1 aria-live="polite" className="mx-auto mt-5 max-w-80 text-balance text-center text-4xl leading-[1.1] text-charcoal-800 sm:max-w-none lg:text-[3.25rem]">
          {mine ? "You inaugurated nnawca.org." : cut ? "It is open. Now sign the stone." : "The chief guest is you."}
        </h1>

        <div data-stone className={`${css.granite} relative mt-8 rounded-[5px] px-5 pb-10 pt-10 text-[#f0c75e] sm:mt-10 sm:px-14 sm:pb-14 sm:pt-14`}>
          <div className={`text-center ${LETTERING}`}>
            <p className="text-[2.7rem] leading-none sm:text-7xl">nnawca.org</p>
            <p className="mt-4 text-lg sm:text-xl">was inaugurated by</p>
          </div>

          {/* The ribbon hangs over the blank line. Cutting it uncovers the place to sign. */}
          <div className="relative mt-4 min-h-60 sm:min-h-72">
            {!ribbonGone && (
              <RibbonCut onSnip={() => { setCut(true); setBursts(1) }} onDone={() => { setCut(true); setRibbonGone(true) }} />
            )}
            {cut && (mine ? <Signed mine={mine} /> : <SignForm onAdded={(s) => { setMine(s); setBursts((n) => n + 1) }} />)}
          </div>

          <p className={`mt-8 text-center text-base sm:text-lg ${LETTERING}`}>Alumni Meet 2026, JNV Navegaon Khairi</p>

          <section className="mt-8 border-t border-[#8a6d1f] pt-8">
            <h2 className="sr-only">The wall of names</h2>
            <p aria-live="polite" className="text-sm text-[#e6d3a0]">
              {count === 0 ? "No names yet. Yours can be the first." : `${count} ${count === 1 ? "name" : "names"} on the stone, newest first`}
            </p>
            <ol className={`mt-4 grid gap-x-10 sm:grid-cols-2 ${LETTERING}`}>
              {stones.map((s, i) => (
                <li
                  key={s.id}
                  className={`flex items-baseline gap-3 rounded-[3px] px-2 py-2 text-xl leading-snug sm:text-[1.4rem] ${s.id === mine?.id ? "bg-[#f0c75e] text-black [text-shadow:none]" : ""}`}
                >
                  <span className="w-7 shrink-0 text-right text-base tabular-nums">{s.number ?? count - i}</span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{s.name}</span>
                </li>
              ))}
            </ol>
            {count > 0 && (
              <Link href="/inaugurators" className={`mt-6 inline-block rounded-[3px] py-2 text-sm font-semibold text-white underline underline-offset-4 ${FOCUS}`}>
                See all the names in signing order
              </Link>
            )}
          </section>
        </div>

        {cut && (
          <div className="mx-auto mt-6 grid max-w-2xl gap-3 sm:grid-cols-2">
            <Link href="/" className="rounded-[5px] bg-brand-600 py-3.5 text-center text-sm font-bold text-white transition-colors hover:bg-brand-700">
              Enter nnawca.org
            </Link>
            <Link href="/meet?register" className="rounded-[5px] border border-brand-600 bg-white py-3.5 text-center text-sm font-bold text-brand-700 transition-colors hover:bg-brand-50">
              Not a member yet? Register
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}

function Signed({ mine }: { mine: Stone }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [])
  return (
    <div ref={ref} tabIndex={-1} className="flex min-h-60 flex-col items-center justify-center sm:min-h-72 text-center outline-none">
      <p className={`text-5xl leading-tight text-white [overflow-wrap:anywhere] sm:text-6xl ${css.carve} ${LETTERING}`}>{mine.name}</p>
      {mine.number && <p className="mt-3 text-base font-semibold">Inaugurator no. {mine.number}</p>}
      <div className="mt-5 flex w-full max-w-sm flex-col gap-2">
        <Link
          href={mine.number ? `/inaugurators?n=${mine.number}#n${mine.number}` : "/inaugurators"}
          className={`rounded-[5px] bg-brand-600 py-3.5 text-sm font-bold text-white transition-colors hover:bg-brand-700 ${FOCUS}`}
        >
          See your name on the stone
        </Link>
      </div>
    </div>
  )
}

function SignForm({ onAdded }: { onAdded: (s: Stone) => void }) {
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
    <form onSubmit={submit} className="flex min-h-60 flex-col items-center justify-between pt-6 sm:min-h-72 sm:pt-14">
      <div className="w-full max-w-xl">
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
          className="w-full rounded-none border-b-2 border-[#f0c75e] bg-transparent px-2 pb-2 text-center font-(family-name:--font-stone) text-3xl text-white outline-none placeholder:text-[#b8a877] focus:border-white focus:bg-white/5 sm:text-4xl"
        />
        <p id="stone-error" role="alert" className="mt-2 text-center text-sm font-semibold text-red-300 empty:hidden">{error}</p>
      </div>
      <button
        type="submit"
        disabled={saving}
        className={`mt-5 w-full max-w-sm rounded-[5px] bg-brand-600 px-6 py-4 text-lg font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-60 ${FOCUS}`}
      >
        {saving ? "Carving your name" : "Put my name on the stone"}
      </button>
    </form>
  )
}
