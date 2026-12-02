import "server-only";
import { turnstileEnabled } from "@/shared/forms/turnstile";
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
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const json = (await res.json()) as { success?: boolean };
    return !json.success;
  } catch {
    // Fail open with honeypot only, rather than block a real enquiry.
    return false;
  }
}
