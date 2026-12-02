import { NextResponse } from "next/server";
import { usesS3 } from "@/backend/forms/blob";
import { store } from "@/backend/forms/store";
import { turnstileEnabled } from "@/shared/forms/turnstile";

export const dynamic = "force-dynamic";

/**
 * Health check for the scheduled monitor (.github/workflows/site-health.yml).
 * Says only whether each dependency answers: no versions, hosts, counts or errors,
 * so it gives an attacker nothing to work with.
 */
export async function GET() {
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
  return NextResponse.json(
    { status: ok ? "ok" : "degraded", database, email, spamCheck, uploads },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
