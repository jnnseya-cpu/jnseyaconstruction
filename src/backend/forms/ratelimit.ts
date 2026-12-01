import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { logEvent } from "./log";
import { store } from "./store";

/**
 * Rate limits (abuse protection). Fixed windows counted in the `counters` table,
 * keyed by a keyed hash of the IP address or email address, so no raw personal
 * data is stored. The daily job clears old windows (purgeRateLimits).
 */
export const LIMITS = {
  /** Any public form submission, per IP address. */
  "form-ip": { max: 20, windowSec: 3600 },
  /** Emails sent from public forms to one outside address. */
  "email-to": { max: 4, windowSec: 86400 },
  /** Signed upload tickets, per IP address. */
  "upload-ip": { max: 40, windowSec: 3600 },
  /** Companies House and Environment Agency lookups, per IP address. */
  "lookup-ip": { max: 60, windowSec: 3600 },
} as const;
export type LimitScope = keyof typeof LIMITS;

/**
 * The visitor's IP address. On Vercel, x-real-ip and x-forwarded-for are set by
 * the platform and cannot be forged by the visitor. cf-connecting-ip is NOT used:
 * the site is not behind Cloudflare, so a visitor could set it to anything.
 */
export async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

export const limitKey = (scope: LimitScope, subject: string, now = Date.now()) => {
  const { windowSec } = LIMITS[scope];
  const window = Math.floor(now / 1000 / windowSec);
  const hash = createHash("sha256").update(`${process.env.SESSION_SECRET ?? "dev"}|${scope}|${subject.trim().toLowerCase()}`).digest("hex").slice(0, 32);
  return `rl:${scope}:${hash}:${window}`;
};

/** Counts one use and says whether the limit is now exceeded. Fails open if the database is down. */
export async function overLimit(scope: LimitScope, subject: string | null | undefined): Promise<boolean> {
  if (!subject) return false;
  try {
    const n = await store().nextSequence(limitKey(scope, subject));
    if (n > LIMITS[scope].max) {
      if (n === LIMITS[scope].max + 1) await logEvent("rate_limited", { scope });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
