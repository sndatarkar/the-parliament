"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { requirePermission } from "@/lib/gate"
import { enforceAdminRateLimit } from "@/modules/admin/rate-limit"
import {
  addDeadAddresses, getInviteStatus, listDeadAddresses, removeDeadAddress, sendInviteBatch, sendInviteTest,
} from "@/modules/inauguration/invite"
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

export async function inviteStatusAction() {
  await requirePermission("announcements:send")
  return getInviteStatus()
}

export async function sendInviteTestAction() {
  const admin = await requirePermission("announcements:send")
  await enforceAdminRateLimit(admin.id, "inauguration-invite-test", 5, 600)
  return { ok: await sendInviteTest({ id: admin.id, email: admin.email }), email: admin.email }
}

export async function sendInviteBatchAction(run: string | null) {
  const admin = await requirePermission("announcements:send")
  await enforceAdminRateLimit(admin.id, "inauguration-invite", 60, 60)
  return sendInviteBatch(admin.id, z.iso.datetime().nullable().parse(run))
}

export async function listDeadAddressesAction() {
  await requirePermission("announcements:send")
  return listDeadAddresses()
}

export async function addDeadAddressesAction(text: string) {
  const admin = await requirePermission("announcements:send")
  await enforceAdminRateLimit(admin.id, "dead-addresses", 30, 60)
  return addDeadAddresses(admin.id, z.string().max(200_000).parse(text))
}

export async function removeDeadAddressAction(emailAddress: string) {
  const admin = await requirePermission("announcements:send")
  await enforceAdminRateLimit(admin.id, "dead-addresses", 30, 60)
  await removeDeadAddress(admin.id, z.string().max(254).parse(emailAddress))
}
