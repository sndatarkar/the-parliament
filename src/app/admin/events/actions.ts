"use server"

import { revalidatePath, updateTag } from "next/cache"
import { requirePermission } from "@/lib/gate"
import { getDefaultSchoolId } from "@/lib/school"
import { prisma } from "@/lib/prisma"
import { sendEmail } from "@/lib/email"
import { resolveEventImage } from "@/lib/r2"
import { notifyCommittee } from "@/modules/committees/service"
import { formatEventDateTime, istToDate } from "@/modules/events/display"
import { rupeesToPaise } from "@/app/(main)/events/create-schema"
import { adminCreateEventSchema, type CreateEventInput } from "./create-schema"

/** Email every "going" attendee that an event was cancelled. Best-effort, sequential. */
async function notifyRsvpsOfCancellation(eventId: string, title: string): Promise<void> {
  const rsvps = await prisma.eventRsvp.findMany({
    where: { eventId, status: "going" },
    select: { userId: true, user: { select: { email: true, legalName: true } } },
  })
  const base = process.env.AUTH_URL || "https://nnawca.org"
  for (const r of rsvps) {
    if (!r.user.email) continue
    await sendEmail(
      "event_cancelled",
      r.user.email,
      { firstName: r.user.legalName?.split(" ")[0] || "there", eventTitle: title, eventsUrl: `${base}/events` },
      r.userId,
    ).catch((e) => console.error(`event_cancelled email failed for ${r.userId}`, e))
  }
}

export async function createAdminEventAction(input: CreateEventInput) {
  const admin = await requirePermission("events:manage")
  const parsed = adminCreateEventSchema.parse(input)

  const schoolId = await getDefaultSchoolId()
  if (!schoolId) throw new Error("No default school configured")

  const startsAt = istToDate(parsed.date, parsed.time)
  if (Number.isNaN(startsAt.getTime())) throw new Error("Invalid date/time")
  const endsAt = new Date(startsAt.getTime() + parsed.durationMinutes * 60_000)

  const [bannerUrl, shareImageUrl] = await Promise.all(
    [parsed.bannerKey, parsed.shareImageKey].map((key) => (key ? resolveEventImage(admin.id, key) : null)),
  )

  const event = await prisma.event.create({
    data: {
      schoolId,
      hostId: admin.id,
      title: parsed.title,
      description: parsed.description ?? null,
      bannerUrl,
      bannerAlt: parsed.bannerAlt || null,
      shareImageUrl,
      priceInPaise: rupeesToPaise(parsed.priceRupees),
      startsAt,
      endsAt,
      mode: parsed.mode === "online" ? "online" : "in-person",
      venue: parsed.mode === "offline" ? parsed.location ?? null : null,
      onlineUrl: parsed.mode === "online" ? parsed.location ?? null : null,
      visibility: parsed.visibility === "network" ? "school" : "public",
      status: "published",
    },
    select: { id: true },
  })

  // New published event enters the cached shared list (tag "events").
  updateTag("events")
  revalidatePath("/admin/events")
  revalidatePath("/events")

  const base = process.env.AUTH_URL || "https://nnawca.org"
  await notifyCommittee("sports_culture", {
    title: `New event: ${parsed.title}`,
    detail: `A new event "${parsed.title}" was scheduled for ${formatEventDateTime(startsAt)}. Review it and schedule the invite waves.`,
    actionUrl: `${base}/admin/events`,
    actionLabel: "Open events",
  }).catch((e) => console.error("committee notify (event) failed", e))

  return { id: event.id, isPaid: parsed.isPaid }
}

/** Toggle homepage-featured flag on an event. Returns the new state. */
export async function toggleEventFeaturedAction(
  eventId: string,
): Promise<{ ok: boolean; featured?: boolean; error?: string }> {
  await requirePermission("events:manage")
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { isFeatured: true } })
  if (!event) return { ok: false, error: "Event not found" }
  const featured = !event.isFeatured
  await prisma.event.update({ where: { id: eventId }, data: { isFeatured: featured } })
  updateTag("events")
  revalidatePath("/admin/events")
  revalidatePath("/events")
  return { ok: true, featured }
}

/** Cancel an event (soft — sets status, keeps the record). */
export async function cancelEventAction(
  eventId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requirePermission("events:manage")
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true, title: true, status: true } })
  if (!event) return { ok: false, error: "Event not found" }
  if (event.status !== "cancelled") {
    await prisma.event.update({ where: { id: eventId }, data: { status: "cancelled" } })
    // Notify everyone with a live RSVP — once (guarded on the status flip above).
    await notifyRsvpsOfCancellation(eventId, event.title).catch((e) =>
      console.error("event cancellation emails failed", { eventId }, e),
    )
  }
  updateTag("events")
  revalidatePath("/admin/events")
  revalidatePath("/events")
  return { ok: true }
}

/**
 * Schedule the staggered "Invite All" waves for an event — Life/Committee now,
 * Premium +2h, Associate +4h, Student +6h. The cron sends them; this returns
 * immediately. Idempotent per event.
 */
export async function inviteAllToEventAction(
  eventId: string,
): Promise<{ ok: boolean; error?: string }> {
  await requirePermission("events:manage")
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, status: true },
  })
  if (!event) return { ok: false, error: "Event not found" }
  if (event.status !== "published") return { ok: false, error: "Only published events can be announced" }
  try {
    const { scheduleEventInvites } = await import("@/modules/events/invites")
    await scheduleEventInvites(eventId)
    return { ok: true }
  } catch (e) {
    console.error(`invite scheduling failed for event ${eventId}`, e)
    return { ok: false, error: "Could not schedule invites" }
  }
}
