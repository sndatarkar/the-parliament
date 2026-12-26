import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { getInauguration, getWall } from "@/modules/inauguration/service"
import { InaugurationClient } from "./inauguration-client"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Inauguration",
  description: "Cut the ribbon, open nnawca.org and leave your name on the stone.",
}

export default async function InaugurationPage() {
  const { open } = await getInauguration()
  if (!open) redirect("/meet")
  return <InaugurationClient initialWall={await getWall()} />
}
