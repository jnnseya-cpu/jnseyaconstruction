import { applicationsCsv } from "@/backend/forms/careers-admin";
import { logEvent } from "@/backend/forms/log";
import { exportAuthorised } from "@/backend/suppliers/auth";

export const dynamic = "force-dynamic";

/**
 * CSV export of applications (section 5a: "CSV export until then").
 * Needs `Authorization: Bearer $EXPORT_SECRET`. Every download is logged (row count only).
 */
export async function GET(req: Request) {
  if (!exportAuthorised(req.headers.get("authorization"))) return new Response("Not found", { status: 404 });
  const csv = await applicationsCsv();
  await logEvent("export_downloaded", { export: "applications", rows: Math.max(0, csv.trim().split("\n").length - 1) });
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="applications-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
