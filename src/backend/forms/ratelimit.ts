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
  /**
   * Sign-in links (staff and suppliers), kept apart from "email-to" so form traffic
   * cannot lock anyone out: 5 an hour per address from one IP address, and 30 an
   * hour per address in total (locking someone out takes many addresses, not 4 posts).
   */
  "signin-pair": { max: 5, windowSec: 3600 },
  "signin-to": { max: 30, windowSec: 3600 },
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

/** Expand an IPv6 address to its 8 groups, or null if it is not one. */
function ipv6Groups(ip: string): string[] | null {
  if (!ip.includes(":")) return null;
  const clean = ip.replace(/^\[|\]$/g, "").split("%")[0].toLowerCase();
  if (clean.includes(".")) return null; // IPv4-mapped: treat as the IPv4 address below
  const [head, tail] = clean.split("::");
  const h = head ? head.split(":") : [];
  const t = tail !== undefined ? (tail ? tail.split(":") : []) : [];
  const groups = tail !== undefined ? [...h, ...Array(8 - h.length - t.length).fill("0"), ...t] : h;
  return groups.length === 8 && groups.every((g) => /^[0-9a-f]{1,4}$/.test(g)) ? groups : null;
}

/**
 * One counter per person, not per spelling: an IPv6 visitor controls a whole /64,
 * so it is counted as one; email addresses drop "+tags", and Gmail ignores dots.
 */
export function normaliseSubject(scope: LimitScope, subject: string): string {
  const s = subject.trim().toLowerCase();
  if (scope === "email-to" || scope === "signin-to") {
    const at = s.lastIndexOf("@");
    if (at < 1) return s;
    let local = s.slice(0, at).split("+")[0];
    let domain = s.slice(at + 1);
    if (domain === "googlemail.com") domain = "gmail.com";
    if (domain === "gmail.com") local = local.replace(/\./g, "");
    return `${local}@${domain}`;
  }
  const v4mapped = s.match(/^(?:::ffff:)(\d+\.\d+\.\d+\.\d+)$/);
  if (v4mapped) return v4mapped[1];
  const g = ipv6Groups(s);
  return g ? `${g.slice(0, 4).map((x) => x.padStart(4, "0")).join(":")}::/64` : s;
}

export const limitKey = (scope: LimitScope, subject: string, now = Date.now()) => {
  const { windowSec } = LIMITS[scope];
  const window = Math.floor(now / 1000 / windowSec);
  const hash = createHash("sha256").update(`${process.env.SESSION_SECRET ?? "dev"}|${scope}|${normaliseSubject(scope, subject)}`).digest("hex").slice(0, 32);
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
