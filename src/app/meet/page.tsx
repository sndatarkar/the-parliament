import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LogoMark } from "@/components/shared/Logo"
import { optionalUser } from "@/modules/auth/session"
import { getInauguration } from "@/modules/inauguration/service"
import { MeetClient } from "./meet-client"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Alumni Meet 2026",
  description: "Register for the NNAWCA Alumni Meet and inaugurate the new nnawca.org.",
}

// The link printed on the Alumni Meet cards. Shows the registration form until the
// inauguration opens, then sends every scan to /inauguration. `?register` keeps the
// form reachable afterwards for people who are not members yet.
export default async function MeetPage({
  searchParams,
}: {
  searchParams: Promise<{ register?: string; wait?: string }>
}) {
  const { register, wait } = await searchParams
  const { open, openAt } = await getInauguration()
  if (open && register === undefined) redirect("/inauguration")
  const user = await optionalUser()

  return (
    <main className="min-h-[100dvh] bg-white">
      <header className="bg-brand-600 px-5 pb-7 pt-5 text-white">
        <div className="mx-auto max-w-xl">
          <p className="flex items-center gap-2.5 font-heading text-lg font-extrabold">
            <span className="rounded-[5px] bg-white p-1"><LogoMark className="h-6 w-6" /></span>
            NNAWCA
          </p>
          <h1 className="mt-5 text-3xl leading-tight">Welcome back to school.</h1>
          <p className="mt-1.5 text-sm">Alumni Meet, 27 December 2026, JNV Navegaon Khairi</p>
        </div>
      </header>
      <div className="mx-auto max-w-xl px-5 py-7">
        <MeetClient
          key={register === undefined ? "scan" : "form"}
          open={open}
          openAt={openAt?.toISOString() ?? null}
          startWaiting={register === undefined && (wait !== undefined || user !== null)}
        />
      </div>
    </main>
  )
}
