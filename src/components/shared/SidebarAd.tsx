"use client"

import { SIDEBAR_FOR_SALE, type AdSetKey } from "@/config/ad-sets"
import type { HouseProductKey } from "@/config/house-products"
import { AdCard } from "./AdCard"
import { AdSpaceCard } from "./AdSpaceCard"
import { HouseAdCard } from "./HouseAd"

export type SidebarAdProps = { set: AdSetKey } | { product: HouseProductKey }

/** The one place that decides what a sidebar ad slot shows. */
export function SidebarAd(props: SidebarAdProps) {
  if (SIDEBAR_FOR_SALE) return <AdSpaceCard />
  return "product" in props ? <HouseAdCard product={props.product} /> : <AdCard set={props.set} />
}
