import { NextResponse } from "next/server";
import { clientIp, overLimit } from "@/backend/forms/ratelimit";
import { lookupWasteCarrier } from "@/backend/suppliers/environmentAgency";
import { normaliseWasteCarrierNumber } from "@/shared/suppliers/tickets";

export const dynamic = "force-dynamic";

/**
 * Waste carrier lookup for the supplier application (step 3) on the
 * Environment Agency public register. 503 means "carry on: we check it later".
 */
export async function GET(_req: Request, { params }: { params: Promise<{ number: string }> }) {
  if (await overLimit("lookup-ip", await clientIp())) return NextResponse.json({ error: "rate-limited" }, { status: 429 });
  // The route parameter is already decoded; decoding again would throw on "%".
  const n = normaliseWasteCarrierNumber((await params).number);
  if (!n) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const result = await lookupWasteCarrier(n.number);
  if (result === null) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  if (result === "not-found") return NextResponse.json({ error: "not-found" }, { status: 404 });
  return NextResponse.json(result, { headers: { "Cache-Control": "private, max-age=300" } });
}
