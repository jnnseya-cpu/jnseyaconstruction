import "server-only";
import { siteUrl } from "@/shared/cms";
import { emit } from "@/backend/events/engine";
import { inbox } from "@/backend/forms/email";
import { logEvent } from "@/backend/forms/log";
import { store } from "@/backend/forms/store";
import { collectFileIds, ensureBucketRules, purgeIncoming, removeObject, writeExport } from "@/backend/forms/blob";
import { construxCsv } from "./export";
import type { SupplierRecord } from "@/shared/suppliers/model";
import { reminderKey, remindersDue } from "@/shared/suppliers/rules";
import { computeOrderGates, newlyBlocked, suspendingExpired, ticketForDocType } from "@/shared/suppliers/tickets";

export async function supplierRecords() {
  return store().list<SupplierRecord>("supplier");
}

/**
 * Daily job (section 5b "Monitoring"; section 9 retention):
 * 1. 30- and 7-day expiry reminders (idempotent, keys kept on the record);
 * 2. suspension from new awards when a document has expired, and the
 *    ticket order gates (an expired ticket blocks only the work that needs it);
 * 3. retention purge of expired records;
 * 4. CONSTRUX daily CSV export.
 */
export async function runDaily(now = new Date()) {
  const s = store();
  let reminders = 0;
  let suspended = 0;
  let reinstated = 0;
  let gatesBlocked = 0;
  const records = await supplierRecords();

  for (const rec of records) {
    const r = rec.data;
    if (r.status === "not-approved") continue;
    const due = remindersDue(r.documents, r.remindersSent, now);
    const sent = [...r.remindersSent];
    for (const { doc, stage, days } of due) {
      const ticket = ticketForDocType(doc.type);
      const consequence = ticket
        ? `If it expires, you cannot receive orders for work that needs ${ticket.label} until it is replaced.`
        : "If a required document expires, you are suspended from new awards until it is replaced.";
      const results = await emit("supplier.document_expiring", {
        to: { email: r.email, phone: r.company.phone, supplierId: rec.id },
        data: {
          name: r.company.contactName,
          ref: rec.ref ?? "",
          document: doc.label,
          documentInSentence: ticket ? doc.label : doc.label.toLowerCase(),
          days: String(days),
          expiry: doc.expiry,
          accountUrl: `${siteUrl()}/suppliers/account`,
          consequence,
        },
      });
      const ok = results.some((x) => x.channel === "email" && x.status === "sent");
      if (ok) {
        sent.push(reminderKey(doc, stage));
        reminders++;
      }
    }
    const isSuspended = suspendingExpired(r.documents, now).length > 0;
    if (isSuspended && !r.suspended) {
      suspended++;
      await emit("supplier.suspended_alert", {
        to: { email: inbox.supplyChain() },
        data: {
          subject: `[${rec.ref}] Suspended from new awards: expired document`,
          body: `${r.company.legalName} has an expired document: ${suspendingExpired(r.documents, now).map((d) => d.label).join(", ")}. The supplier is suspended from new awards until it is replaced.`,
        },
      });
      await emit("supplier.suspended", {
        to: { email: r.email, phone: r.company.phone, supplierId: rec.id },
        data: { name: r.company.contactName, ref: rec.ref ?? "", accountUrl: `${siteUrl()}/suppliers/account` },
      });
    }
    if (!isSuspended && r.suspended) reinstated++;

    // Ticket order gates: block the work an expired or missing ticket covers.
    const gates = computeOrderGates(r, now);
    const blockedNow = newlyBlocked(r.orderGates, gates);
    if (blockedNow.length && r.orderGates) {
      gatesBlocked += blockedNow.length;
      const lines = blockedNow.map((g) => `- ${g.label}: ${g.blockedBy.map((b) => `${b.label} (${b.detail})`).join("; ")}`).join("\n");
      await emit("supplier.order_blocked_alert", {
        to: { email: inbox.supplyChain() },
        data: {
          subject: `[${rec.ref}] Blocked from orders: ticket missing or expired`,
          body: `${r.company.legalName} can no longer receive orders for:\n${lines}\n\nThe block lifts when a valid ticket is uploaded.`,
        },
      });
      await emit("supplier.order_blocked", {
        to: { email: r.email, phone: r.company.phone, supplierId: rec.id },
        data: {
          name: r.company.contactName,
          ref: rec.ref ?? "",
          items: blockedNow.map((g) => `- ${g.label}: upload ${g.blockedBy.map((b) => b.toUnblock).join("; and ")}`).join("\n"),
          accountUrl: `${siteUrl()}/suppliers/account`,
        },
      });
    }
    const gatesChanged = JSON.stringify(gates) !== JSON.stringify(r.orderGates ?? []);
    if (sent.length !== r.remindersSent.length || isSuspended !== r.suspended || gatesChanged) {
      await s.update<SupplierRecord>("supplier", rec.id, {
        ...r,
        remindersSent: sent,
        suspended: isSuspended,
        orderGates: gates,
        orderGatesAt: gatesChanged ? now.toISOString() : r.orderGatesAt,
      });
    }
  }

  // Retention (section 9): delete the files of records that are about to expire, then the records.
  let filesDeleted = 0;
  for (const kind of ["enquiry", "diagnostic", "application", "supplier_draft", "supplier"] as const) {
    for (const r of await s.list(kind)) {
      if (!r.expiresAt || new Date(r.expiresAt) >= now) continue;
      for (const id of collectFileIds(r.data)) {
        await removeObject("files", id);
        filesDeleted++;
      }
    }
  }
  const purged = await s.purgeExpired(now);
  await s.purgeRateLimits();
  const incomingPurged = await purgeIncoming();
  // Re-applies the bucket upload and clean-up rules in case they were changed or removed.
  await ensureBucketRules();
  const csv = construxCsv((await supplierRecords()).map((x) => ({ ref: x.ref, data: x.data })), now);
  const file = `construx-suppliers-${now.toISOString().slice(0, 10)}.csv`;
  await writeExport(file, csv);

  const summary = { reminders, suspended, reinstated, gatesBlocked, purged, filesDeleted, incomingPurged, exported: records.length, file };
  await logEvent("daily_job", summary);
  return summary;
}
