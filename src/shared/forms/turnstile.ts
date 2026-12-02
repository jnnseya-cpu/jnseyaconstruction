/**
 * Cloudflare Turnstile (the human check on every form).
 *
 * The site key is public by design: it is sent to every visitor's browser.
 * It may be set as NEXT_PUBLIC_TURNSTILE_SITE_KEY or as TURNSTILE_SITE_KEY
 * (Vercel warns about NEXT_PUBLIC_ names containing "KEY"); the root layout
 * publishes it in a <meta> tag so the browser can read either. The secret key
 * (TURNSTILE_SECRET_KEY) stays on the server.
 */
export const TURNSTILE_META = "turnstile-site-key";

export const turnstileSiteKey = () => process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || process.env.TURNSTILE_SITE_KEY || "";

/** The check is enforced only when both keys are set: half a setup must never block real enquiries. */
export const turnstileEnabled = () => !!(process.env.TURNSTILE_SECRET_KEY && turnstileSiteKey());
