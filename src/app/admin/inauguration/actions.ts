"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { requirePermission } from "@/lib/gate"
import { enforceAdminRateLimit } from "@/modules/admin/rate-limit"
import { hideStone, setOpenAt } from "@/modules/inauguration/service"

const modeSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("now") }),
  z.object({ mode: z.literal("close") }),
  // datetime-local value, read as India time whatever the admin's device is set to.
  z.object({ mode: z.literal("at"), at: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/) }),
])

export async function setInaugurationAction(input: z.input<typeof modeSchema>) {
  const admin = await requirePermission("events:manage")
  await enforceAdminRateLimit(admin.id, "inauguration-save", 30, 60)
  const v = modeSchema.parse(input)
  await setOpenAt(admin.id, v.mode === "close" ? null : v.mode === "now" ? new Date() : new Date(`${v.at}:00+05:30`))
  revalidatePath("/admin/inauguration")
}

export async function hideStoneAction(id: string) {
  const admin = await requirePermission("events:manage")
  await enforceAdminRateLimit(admin.id, "inauguration-stone", 120, 60)
  await hideStone(z.string().uuid().parse(id))
  revalidatePath("/admin/inauguration")
}
