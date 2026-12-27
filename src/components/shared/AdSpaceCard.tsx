"use client"

import Link from "next/link"
import { Mail, Megaphone } from "lucide-react"
import { AD_SPACE_ID } from "@/config/ad-sets"
import { useAdImpression, trackAdClick } from "@/lib/ad-beacon"

const MAILTO = `mailto:admin@nnawca.org?subject=${encodeURIComponent("Advertise in the NNAWCA sidebar")}`

/**
 * Shown in every sidebar ad slot while the space is for sale (SIDEBAR_FOR_SALE).
 * It keeps the size of the ad it stands in for: `ratio` is the image's width / height.
 * Without it the card is about as tall as a house-product card.
 */
export function AdSpaceCard({ ratio }: { ratio?: number }) {
  const ref = useAdImpression<HTMLDivElement>(AD_SPACE_ID, "sidebar")

  return (
    <div
      ref={ref}
      style={{ aspectRatio: ratio }}
      className="flex min-h-[280px] flex-col items-center justify-center rounded-[5px] border-2 border-dashed border-brand bg-white p-5 text-center"
    >
      {ratio && (
        <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-[6px] bg-brand-50 text-brand">
          <Megaphone aria-hidden className="h-7 w-7" />
        </span>
      )}
      <p className="font-heading text-balance text-2xl font-extrabold leading-tight text-gray-900">This ad space is for sale</p>
      <p className="mt-3 text-sm leading-relaxed text-gray-600">
        Show your business to JNV Nagpur alumni, right here.
      </p>
      <p className="mt-5 text-balance text-sm leading-relaxed text-gray-600">
        Contact the <Link href="/committee" className="font-semibold text-gray-900 underline underline-offset-2 hover:text-brand-700">NNAWCA President</Link> or write to
      </p>
      <a
        href={MAILTO}
        onClick={() => trackAdClick(AD_SPACE_ID, "sidebar")}
        className="mt-3 inline-flex items-center gap-2 rounded-[4px] bg-brand-700 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-800"
      >
        <Mail aria-hidden className="h-4 w-4" />
        admin@nnawca.org
      </a>
    </div>
  )
}
