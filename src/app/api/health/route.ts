import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { usesS3 } from "@/backend/forms/blob";
import { store } from "@/backend/forms/store";
import { turnstileEnabled } from "@/shared/forms/turnstile";

export const dynamic = "force-dynamic";

/**
 * Health check for the scheduled monitor (.github/workflows/site-health.yml).
 * The public answer is only "ok" or "degraded". Which part is down (for example
 * that the human check is off) is shown only with `Authorization: Bearer
 * HEALTH_TOKEN` (32+ characters, its own secret, never the cron secret).
 * No versions, hosts, counts or errors either way.
 */
function detailAllowed(header: string | null) {
  const s = process.env.HEALTH_TOKEN;
  if (!s || s.length < 32 || !header) return false;
  const expected = Buffer.from(`Bearer ${s}`);
  const got = Buffer.from(header);
  return got.length === expected.length && timingSafeEqual(got, expected);
}

export async function GET(req: Request) {
  let database: "ok" | "down" = "ok";
  try {
    await store().findByRef("enquiry", "__health__");
  } catch {
    database = "down";
  }
  const email = process.env.SMTP_URL ? "configured" : "missing";
  // The human check on every form (Cloudflare Turnstile): needs both keys.
  const spamCheck = turnstileEnabled() ? "configured" : "missing";
  const uploads = usesS3() ? "configured" : "missing";
  const ok = database === "ok" && email === "configured" && spamCheck === "configured" && uploads === "configured";
  const status = ok ? "ok" : "degraded";
  return NextResponse.json(
    detailAllowed(req.headers.get("authorization")) ? { status, database, email, spamCheck, uploads } : { status },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
