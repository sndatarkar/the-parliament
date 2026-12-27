import type { Metadata } from "next"
import { Tiro_Devanagari_Marathi } from "next/font/google"
import { redirect } from "next/navigation"
import { getInauguration, getWall } from "@/modules/inauguration/service"
import { InaugurationClient } from "./inauguration-client"

// The lettering cut into the stone. Covers names written in Hindi and Marathi too.
const stoneFont = Tiro_Devanagari_Marathi({ variable: "--font-stone", subsets: ["latin"], weight: "400" })

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Inauguration",
  description: "Cut the ribbon, open nnawca.org and leave your name on the stone.",
}

export default async function InaugurationPage() {
  const { open } = await getInauguration()
  if (!open) redirect("/meet")
  return (
    <div className={stoneFont.variable}>
      <InaugurationClient initialWall={await getWall()} />
    </div>
  )
}
