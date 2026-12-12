import "server-only";
import { turnstileEnabled } from "@/shared/forms/turnstile";
import { domains } from "@/shared/content/settings";
import { logEvent } from "./log";
import { clientIp, overLimit } from "./ratelimit";
import { spamContentReason } from "./spam-content";

/** Honeypot field name. Real people never see or fill it. */
export const HONEYPOT = "website_url";

/**
 * Spam protection without a visual puzzle (section 6, rule 2): honeypot plus
 * Cloudflare Turnstile when keys are configured, plus a narrow content
 * filter for SEO pitches and look-alike domains (spam-content.ts).
 */
function allowedHostnames() {
  const hosts = new Set([domains.canonical, ...domains.redirects, "localhost"]);
  try {
    if (process.env.SITE_URL) hosts.add(new URL(process.env.SITE_URL).hostname);
    if (process.env.VERCEL_URL) hosts.add(process.env.VERCEL_URL.split(":")[0]);
    if (process.env.VERCEL_BRANCH_URL) hosts.add(process.env.VERCEL_BRANCH_URL.split(":")[0]);
  } catch {
    /* malformed SITE_URL: keep the fixed list */
  }
  return hosts;
}

export async function isSpam(form: FormData, ip?: string | null): Promise<boolean> {
  const hp = form.get(HONEYPOT);
  if (typeof hp === "string" && hp.trim() !== "") return true;
  ip ??= await clientIp();
  // Too many submissions from one address: treated like spam (silent "thank you").
  if (await overLimit("form-ip", ip)) return true;
  const rule = spamContentReason(form);
  if (rule) {
    // Rule name only: no personal data in logs (NF-08).
    await logEvent("spam_blocked", { rule });
    return true;
  }
  // Only when both keys are set: with the secret alone, no browser could pass the check.
  if (!turnstileEnabled()) return false;
  const secret = process.env.TURNSTILE_SECRET_KEY!;
  const token = form.get("cf-turnstile-response");
  if (typeof token !== "string" || !token) return true;
  if (token.length > 2048) return true;
  let res: Response;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(5000) });
  } catch {
    // Cloudflare unreachable: fail open (honeypot, rate limit and content filter still apply) rather than lose a real enquiry.
    await logEvent("turnstile_unavailable", { context: "spam" });
    return false;
  }
  try {
    const json = (await res.json()) as { success?: unknown; hostname?: unknown };
    if (json.success !== true) return true;
    // A token minted on someone else's site with our key is not accepted.
    return typeof json.hostname === "string" && !allowedHostnames().has(json.hostname.toLowerCase());
  } catch {
    // Cloudflare answered, but not with a verdict: not a pass.
    return true;
  }
}
