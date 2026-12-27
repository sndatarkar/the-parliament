"use client"

import { AD_SETS, SIDEBAR_FOR_SALE, type AdSetKey } from "@/config/ad-sets"
import type { HouseProductKey } from "@/config/house-products"
import { AdCard } from "./AdCard"
import { AdSpaceCard } from "./AdSpaceCard"
import { HouseAdCard } from "./HouseAd"

export type SidebarAdProps = { set: AdSetKey } | { product: HouseProductKey }

/** The one place that decides what a sidebar ad slot shows. */
export function SidebarAd(props: SidebarAdProps) {
  if ("product" in props) return SIDEBAR_FOR_SALE ? <AdSpaceCard /> : <HouseAdCard product={props.product} />
  const { width, height } = AD_SETS[props.set]
  return SIDEBAR_FOR_SALE ? <AdSpaceCard ratio={width / height} /> : <AdCard set={props.set} />
}
