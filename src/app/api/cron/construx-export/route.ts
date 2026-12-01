import { logEvent } from "@/backend/forms/log";
import { exportAuthorised } from "@/backend/suppliers/auth";
import { construxCsv } from "@/backend/suppliers/export";
import { supplierRecords } from "@/backend/suppliers/jobs";

export const dynamic = "force-dynamic";

/**
 * CONSTRUX supplier records as CSV (stand-in for the CONSTRUX supplier API).
 * Needs `Authorization: Bearer $EXPORT_SECRET`. Every download is logged (row count only).
 */
export async function GET(req: Request) {
  if (!exportAuthorised(req.headers.get("authorization"))) return new Response("Not found", { status: 404 });
  const rows = (await supplierRecords()).map((r) => ({ ref: r.ref, data: r.data }));
  const csv = construxCsv(rows);
  await logEvent("export_downloaded", { export: "construx-suppliers", rows: rows.length });
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="construx-suppliers-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
