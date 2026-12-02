import { NextResponse } from "next/server";
import { usesS3 } from "@/backend/forms/blob";
import { store } from "@/backend/forms/store";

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
  const spamCheck = process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? "configured" : "missing";
  const uploads = usesS3() ? "configured" : "missing";
  const ok = database === "ok" && email === "configured" && spamCheck === "configured" && uploads === "configured";
  return NextResponse.json(
    { status: ok ? "ok" : "degraded", database, email, spamCheck, uploads },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
