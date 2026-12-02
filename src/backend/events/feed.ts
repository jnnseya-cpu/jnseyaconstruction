import "server-only";
import { store, type StoredRecord } from "@/backend/forms/store";
import type { Delivery, Notification } from "./engine";

/** In-app feeds: the supplier account and the staff dashboard. */
export async function notificationsFor(audience: "supplier" | "staff", supplierId?: string, limit = 10): Promise<StoredRecord<Notification>[]> {
  const all = await store().list<Notification>("notification");
  return all
    .filter((n) => n.data.audience === audience && (audience === "staff" || n.data.supplierId === supplierId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

/** Deliveries for the staff dashboard, newest first. */
export async function recentDeliveries(limit = 50): Promise<StoredRecord<Delivery>[]> {
  const all = await store().list<Delivery>("delivery");
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

/** Counts per status over the last `days` days (default 30). */
export async function deliveryStats(days = 30) {
  const since = Date.now() - days * 86400_000;
  const rows = (await store().list<Delivery>("delivery")).filter((d) => new Date(d.createdAt).getTime() >= since);
  const by = (status: Delivery["status"]) => rows.filter((r) => r.data.status === status).length;
  const perChannel: Record<string, number> = {};
  for (const r of rows) if (r.data.status === "sent") perChannel[r.data.channel] = (perChannel[r.data.channel] ?? 0) + 1;
  return { attempted: rows.filter((r) => r.data.status !== "skipped").length, sent: by("sent"), failed: by("failed"), sandbox: by("sandbox"), skipped: by("skipped"), perChannel };
}
