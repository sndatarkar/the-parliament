// Client-safe tokenizer for rendering message/comment bodies: splits text into
// plain runs, @mentions (profile links) and bare URLs. Kept pure + DB-free so it
// can be unit-tested and imported into client components (unlike modules/feed/
// mentions.ts, which pulls in prisma). The lookbehind stops email local-parts
// (me@site.com) from registering as a mention.
export type BodyToken =
  | { type: "text"; value: string }
  | { type: "mention"; handle: string; value: string }
  | { type: "url"; value: string }

/**
 * The one definition of an @mention, shared by every renderer and by the server
 * code that notifies people. Usernames are hyphenated slugs ("meera-joshi"),
 * so \w is not enough. The last character can't be . or -, which leaves a
 * sentence's full stop outside the link. Use with the "i" flag.
 */
export const MENTION_SOURCE = "(?<![a-z0-9._-])@[a-z0-9](?:[a-z0-9._-]{0,58}[a-z0-9_])"

const SPLIT_RE = new RegExp(`(${MENTION_SOURCE}|https?:\\/\\/\\S+)`, "gi")

export function tokenizeBody(text: string): BodyToken[] {
  const out: BodyToken[] = []
  for (const part of text.split(SPLIT_RE)) {
    if (!part) continue
    if (/^@[a-z0-9]/i.test(part)) out.push({ type: "mention", handle: part.slice(1), value: part })
    else if (/^https?:\/\//i.test(part)) out.push({ type: "url", value: part })
    else out.push({ type: "text", value: part })
  }
  return out
}
