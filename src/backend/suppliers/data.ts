import "server-only";
import { store, type StoredRecord } from "@/backend/forms/store";
import { getSupplierSession, hashToken } from "./auth";
import type { SupplierDraftData, SupplierRecord } from "@/shared/suppliers/model";

/** Server-side reads for the supplier pages (kept out of "use server" files so they are not callable actions). */
export async function loadDraft(token: string): Promise<StoredRecord<SupplierDraftData> | null> {
  if (!token || token.length > 100) return null;
  const rec = await store().findByRef<SupplierDraftData>("supplier_draft", hashToken(token));
  if (!rec || (rec.expiresAt && new Date(rec.expiresAt) < new Date())) return null;
  return rec;
}

export async function getSignedInSupplier(): Promise<StoredRecord<SupplierRecord> | null> {
  const session = await getSupplierSession();
  if (!session) return null;
  const rec = await store().get<SupplierRecord>("supplier", session.id);
  // A session issued before the last sign-out is no longer valid.
  if (!rec || (rec.data.sessionVersion ?? 0) !== session.version) return null;
  return rec;
}
