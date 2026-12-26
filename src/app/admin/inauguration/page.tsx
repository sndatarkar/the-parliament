import { requirePermission } from "@/lib/gate"
import { getInauguration, getWall } from "@/modules/inauguration/service"
import { InaugurationAdmin } from "./inauguration-admin"

export const dynamic = "force-dynamic"

export default async function AdminInaugurationPage() {
  await requirePermission("events:manage")
  const [{ open, openAt }, wall] = await Promise.all([getInauguration(), getWall()])
  return <InaugurationAdmin open={open} openAt={openAt?.toISOString() ?? null} wall={wall} />
}
