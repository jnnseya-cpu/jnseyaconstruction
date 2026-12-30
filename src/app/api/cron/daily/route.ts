import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { cronAuthorised } from "@/backend/suppliers/auth";
import { runDaily } from "@/backend/suppliers/jobs";

export const dynamic = "force-dynamic";

/** Called once a day by Cloud Scheduler with `Authorization: Bearer $CRON_SECRET`. */
async function handle(req: Request) {
  if (!cronAuthorised(req.headers.get("authorization"))) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  try {
    const result = await runDaily();
    // Refresh every page once a day: launch-day wording, vacancy closing dates and review dates stay current.
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, ...result, pagesRefreshed: true });
  } catch (err) {
    console.error(JSON.stringify({ event: "daily_job_failed", error: err instanceof Error ? err.name : "unknown" }));
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
