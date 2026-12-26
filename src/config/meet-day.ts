// The Alumni Meet, 27 December 2026 (India time). Safe to import on client and server.
export const MEET_START = Date.parse("2026-12-27T00:00:00+05:30")
export const MEET_END = Date.parse("2026-12-28T00:00:00+05:30")

/**
 * Until the Meet is over the site shows no membership plans and sells none: money is
 * collected only through the payment QR on the cards. Ends by itself at midnight.
 * Links are hidden in globals.css via <html data-membership="off">, set in app/layout.tsx.
 */
export const membershipHidden = (now = Date.now()) => now < MEET_END
