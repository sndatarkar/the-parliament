// Email sponsor footer: a "Sponsored by" strip appended to NON-transactional
// mail only. Receipts, verification and password resets stay 100% ad-free — both
// for trust and for deliverability (promo content in a receipt reclassifies it as
// marketing and hurts inbox placement, and could bury a password reset in spam).
//
// Pure string work — no DB. The send path (email/service.ts) calls injectEmailSponsor
// on the rendered HTML and records the impression separately.

import { RAJMUDRA_AD, rajmudraHref } from "@/config/sponsor-ads"
import { BUILDER_CREDIT } from "@/lib/email-layout"

// Categories that carry the footer. Excludes transactional (receipts/auth),
// admin (internal ops), and institutional (official association comms).
const SPONSORED_EMAIL_CATEGORIES: ReadonlySet<string> = new Set([
  "lifecycle",
  "reminder",
  "wish",
  "engagement",
  "digest",
  "marketing",
])

export function isSponsoredEmailCategory(category: string): boolean {
  return SPONSORED_EMAIL_CATEGORIES.has(category)
}

const FONT =
  "'Poppins','Century Gothic',system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"

// The signature-bar row that opens emailShell's footer. We insert the sponsor
// strip immediately before it, so it sits between the body and the footer.
export const EMAIL_FOOTER_ANCHOR =
  '<tr><td style="font-size:0;line-height:0"><div style="display:flex;height:2px">'

const SITE = process.env.AUTH_URL || "https://nnawca.org"

// The banner is decorative brand art; everything a reader needs (who, what, the
// link) is live text below it, because many mail clients block images. PNG, not
// WebP: Outlook can't show WebP.
function sponsorStripHtml(): string {
  const url = rajmudraHref("email")
  return `<tr><td style="padding:2px 32px 26px">
<p style="margin:0 0 8px;font-family:${FONT};font-size:11px;color:#6B7688">Sponsored by ${RAJMUDRA_AD.advertiser}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#FFF3E0" style="background:#FFF3E0">
<tr><td bgcolor="#FF5000" style="background:#FF5000;font-size:0;line-height:0"><a href="${url}" style="text-decoration:none"><img src="${SITE}/ads/rajmudra-email.png" width="536" alt="Build it. Own it." style="display:block;width:100%;height:auto;border:0;font-family:${FONT};font-size:28px;line-height:1.6;font-weight:700;color:#ffffff;text-align:center"></a></td></tr>
<tr><td align="center" style="padding:20px 20px 24px">
<p style="margin:0 0 16px;font-family:${FONT};font-size:15px;font-weight:600;line-height:1.5;color:#1E120D">${RAJMUDRA_AD.tagline}</p>
<a href="${url}" style="display:inline-block;font-family:${FONT};font-size:14px;font-weight:600;color:#ffffff;background:#1E120D;text-decoration:none;border-radius:2px;padding:12px 24px">${RAJMUDRA_AD.cta}</a>
</td></tr></table>
</td></tr>`
}

/**
 * Insert the sponsor strip before the footer for eligible categories. Returns the
 * HTML unchanged for transactional/admin/institutional mail, or when the anchor is
 * absent (a body that didn't come from emailShell) — so it can never corrupt an
 * email it doesn't understand.
 */
export function injectEmailSponsor(html: string, category: string): string {
  if (!isSponsoredEmailCategory(category)) return html
  if (!html.includes(EMAIL_FOOTER_ANCHOR)) return html
  return html.replace(BUILDER_CREDIT, "").replace(EMAIL_FOOTER_ANCHOR, sponsorStripHtml() + EMAIL_FOOTER_ANCHOR)
}
