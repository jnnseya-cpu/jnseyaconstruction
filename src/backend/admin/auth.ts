import "server-only";
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { store, type StoredRecord } from "@/backend/forms/store";
import { hashToken, sign } from "@/backend/suppliers/auth";
import { mailboxes } from "@/shared/content/settings";

/**
 * Staff sign-in for the admin area (/admin): one-time email links, only for
 * addresses on the allow-list (ADMIN_EMAILS, comma-separated; default the
 * justin.n@ and contact@ mailboxes). Sessions are signed cookies limited to
 * /admin, 12 hours, revoked on every device by sign-out (sessionVersion) or by
 * removing the address from the allow-list.
 */

export const STAFF_COOKIE = "nseya_staff";
const SESSION_HOURS = 12;
export const STAFF_LINK_MINUTES = 15;

export interface StaffRecord {
  email: string;
  sessionVersion: number;
  lastSignInAt?: string;
}

export function staffAllowList(): string[] {
  const raw = process.env.ADMIN_EMAILS?.trim();
  const list = raw ? raw.split(",") : [mailboxes.justin, mailboxes.contact];
  return list.map((e) => e.trim().toLowerCase()).filter(Boolean);
}
export const isStaffEmail = (email: string) => staffAllowList().includes(email.trim().toLowerCase());

const staffRef = (email: string) => hashToken(`staff:${email.trim().toLowerCase()}`);

async function staffRecord(email: string): Promise<StoredRecord<StaffRecord> | null> {
  return store().findByRef<StaffRecord>("staff", staffRef(email));
}

export async function ensureStaffRecord(email: string): Promise<StoredRecord<StaffRecord>> {
  const existing = await staffRecord(email);
  if (existing) return existing;
  return store().insert<StaffRecord>("staff", { email: email.trim().toLowerCase(), sessionVersion: 0 }, { ref: staffRef(email) });
}

export async function setStaffSession(rec: StoredRecord<StaffRecord>) {
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  // "staff:" prefix: a supplier cookie can never be replayed as a staff session.
  const payload = `staff:${rec.id}.${exp}.${rec.data.sessionVersion}`;
  (await cookies()).set(STAFF_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function clearStaffSession() {
  (await cookies()).delete({ name: STAFF_COOKIE, path: "/admin" });
}

/** The signed-in staff member, or null. Checks signature, expiry, session version and the allow-list. */
export async function getStaff(): Promise<StoredRecord<StaffRecord> | null> {
  const raw = (await cookies()).get(STAFF_COOKIE)?.value;
  if (!raw || !raw.startsWith("staff:")) return null;
  const i = raw.lastIndexOf(".");
  const payload = raw.slice(0, i);
  const sig = raw.slice(i + 1);
  const expected = sign(payload);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const [id, exp, version] = payload.slice("staff:".length).split(".");
  if (!id || !version || Number(exp) < Date.now()) return null;
  const rec = await store().get<StaffRecord>("staff", id);
  if (!rec || rec.data.sessionVersion !== Number(version) || !isStaffEmail(rec.data.email)) return null;
  return rec;
}
