import { z } from "zod"

/** Validation for admin-created events. Kept out of the "use server" file so it
 *  can be exported (a non-async value) and unit-tested. */
export const adminCreateEventSchema = z
  .object({
    title: z.string().min(2).max(200),
    description: z.string().max(4000).optional().nullable(),
    // ISO date string YYYY-MM-DD from <input type="date">.
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    // HH:MM 24h from <input type="time">.
    time: z.string().regex(/^\d{2}:\d{2}$/),
    durationMinutes: z.number().int().min(15).max(60 * 24 * 7),
    location: z.string().max(240).optional().nullable(),
    isPaid: z.boolean(),
    // Whole rupees, same cap as member-created events.
    priceRupees: z.number().int().min(0).max(100000).optional(),
    mode: z.enum(["online", "offline"]),
    visibility: z.enum(["network", "public"]),
    // Storage keys from /api/uploads/sign, resolved to URLs in the action.
    bannerKey: z.string().max(300).optional().nullable(),
    shareImageKey: z.string().max(300).optional().nullable(),
    bannerAlt: z.string().trim().max(300).optional().nullable(),
  })
  .refine((e) => !e.isPaid || !!e.priceRupees, { message: "Enter a ticket price", path: ["priceRupees"] })
  .transform((e) => ({ ...e, priceRupees: e.isPaid ? e.priceRupees : 0 }))

export type CreateEventInput = z.input<typeof adminCreateEventSchema>
