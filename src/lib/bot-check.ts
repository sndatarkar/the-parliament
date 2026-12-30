import { checkBotId } from "botid/server"

/**
 * Vercel BotID (invisible, no puzzle). Any route that calls this must also be listed
 * in src/instrumentation-client.ts, or every real visitor is reported as a bot.
 *
 * Allows the request if the check itself fails (BotID down, or not running on Vercel):
 * signup must not stop working because of it. The per-IP limit still applies.
 */
export async function isLikelyBot(): Promise<boolean> {
  try {
    return (await checkBotId()).isBot
  } catch (e) {
    console.error("BotID check failed, allowing the request:", e)
    return false
  }
}
