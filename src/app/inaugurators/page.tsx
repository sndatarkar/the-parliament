import type { Metadata } from "next"
import Link from "next/link"
import { unstable_cache } from "next/cache"
import { LogoMark } from "@/components/shared/Logo"
import { getInauguration, listInaugurators } from "@/modules/inauguration/service"
import { LiveRefresh } from "./live-refresh"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "The Inaugurators",
  description: "The Navodians who inaugurated nnawca.org at Alumni Meet 2026, JNV Navegaon Khairi, in the order they signed the stone.",
}

// Shared by all visitors: a full hall watching the stone costs one read every 5 seconds.
const getNames = unstable_cache(listInaugurators, ["inaugurators"], { revalidate: 5 })

const engraved = "[text-shadow:0_1px_0_rgba(255,255,255,0.18),0_-1px_1px_rgba(0,0,0,0.9)]"

/** The permanent record of the inauguration: one stone, every name, in order. */
export default async function InauguratorsPage({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  const mine = Number((await searchParams).n) || 0 // ?n=27 lights up that person's name
  const [cached, { open }] = await Promise.all([getNames(), getInauguration()])
  // Someone who signed a second ago may not be in the shared copy yet.
  const names = mine > cached.length ? await listInaugurators() : cached

  return (
    <main className="min-h-[100dvh] bg-brand-50 px-4 pb-14 pt-6 sm:px-6">
      {open && <LiveRefresh />}
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="inline-flex items-center gap-2 font-heading text-lg font-extrabold text-charcoal-800">
          <LogoMark className="h-8 w-8" /> NNAWCA
        </Link>

        <div className="mt-6 rounded-[5px] border-[6px] border-[#8a6d1f] bg-[linear-gradient(150deg,#303036,#141417_40%,#1b1b1f_70%,#2a2a30)] px-5 py-10 text-[#f0c75e] shadow-xl sm:px-12 sm:py-14">
          <header className={`text-center ${engraved}`}>
            <h1 className="text-4xl leading-tight sm:text-5xl">The Inaugurators</h1>
            <p className="mx-auto mt-4 max-w-xl text-base">
              nnawca.org was inaugurated by these Navodians at Alumni Meet 2026, JNV Navegaon Khairi.
            </p>
          </header>
          <hr className="mx-auto my-8 border-[#8a6d1f] sm:my-10" />
          {names.length === 0 ? (
            <p className="py-6 text-center text-lg">The names will be engraved here at the inauguration.</p>
          ) : (
            <ol className={`grid grid-cols-1 gap-x-10 gap-y-3 min-[420px]:grid-cols-2 lg:grid-cols-3 ${engraved}`}>
              {names.map((s, i) => (
                <li
                  key={s.id}
                  id={`n${i + 1}`}
                  className={`flex scroll-mt-40 items-baseline gap-3 rounded-[3px] px-2 py-1 font-heading text-lg font-bold ${i + 1 === mine ? "bg-[#f0c75e] text-black [text-shadow:none]" : ""}`}
                >
                  <span className="w-9 shrink-0 text-right text-sm tabular-nums">{i + 1}</span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{s.name}</span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-gray-700">
            {names.length > 0 && `${names.length} ${names.length === 1 ? "name" : "names"}, in the order they signed.`}
          </p>
          {open && (
            <Link href="/inauguration" className="rounded-[5px] bg-brand-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-700">
              Add your name
            </Link>
          )}
        </div>
      </div>
    </main>
  )
}
