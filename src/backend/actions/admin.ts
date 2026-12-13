"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { clearStaffSession, ensureStaffRecord, getStaff, isStaffEmail, setStaffSession, STAFF_LINK_MINUTES } from "@/backend/admin/auth";
import { isBrandCompany } from "@/backend/events/branding";
import { emit } from "@/backend/events/engine";
import { TEMPLATES } from "@/backend/events/templates";
import { logEvent } from "@/backend/forms/log";
import { clientIp, overLimit } from "@/backend/forms/ratelimit";
import { isSpam } from "@/backend/forms/spam";
import { store } from "@/backend/forms/store";
import { hashToken, newToken } from "@/backend/forms/tokens";
import { siteUrl } from "@/shared/cms";
import { eventDef } from "@/shared/events/catalogue";
import { email as emailSchema } from "@/shared/forms/validate";

/* Staff area (/admin). Every action checks the session on the server. */

/**
 * Same answer, in the same time, whether or not the address is allowed, so nobody
 * can test which addresses are staff: the link is created and sent after the
 * response. Sign-in links have their own limits (not the public-form email limit).
 */
export async function requestStaffLink(form: FormData): Promise<void> {
  const ip = await clientIp();
  if (!(await isSpam(form, ip))) {
    const parsed = emailSchema.safeParse(String(form.get("email") ?? ""));
    const addr = parsed.success ? parsed.data.toLowerCase() : "";
    after(async () => {
      try {
        const allowed = !!addr && isStaffEmail(addr);
        if (allowed && !(await overLimit("signin-pair", `${addr}|${ip ?? ""}`)) && !(await overLimit("signin-to", addr))) {
          const { token, hash } = newToken();
          await store().insert("staff_login_token", { email: addr }, { ref: hash, expiresAt: new Date(Date.now() + STAFF_LINK_MINUTES * 60_000) });
          await emit("staff.signin_link", {
            to: { email: addr },
            data: { minutes: String(STAFF_LINK_MINUTES), signinUrl: `${siteUrl()}/admin/sign-in/verify?token=${token}` },
          });
        }
        await logEvent("staff_login_requested", { matched: allowed });
      } catch (err) {
        await logEvent("form_failed", { form: "staff sign-in", context: "staff sign-in", error: err instanceof Error ? err.name : "unknown" }, { alertOnRepeat: true });
      }
    });
  }
  redirect("/admin/sign-in?sent=1");
}

/** Consumes the one-time link by POST (email scanners open links but do not submit forms). */
export async function consumeStaffLogin(form: FormData): Promise<void> {
  const token = String(form.get("token") ?? "");
  const rec = /^[A-Za-z0-9_-]{20,100}$/.test(token) ? await store().consumeByRef<{ email: string }>("staff_login_token", hashToken(token)) : null;
  if (!rec || !rec.expiresAt || new Date(rec.expiresAt) < new Date() || !isStaffEmail(rec.data.email)) {
    await logEvent("staff_signed_in", { ok: false });
    redirect("/admin/sign-in?expired=1");
  }
  const staff = await ensureStaffRecord(rec.data.email);
  await store().update("staff", staff.id, { ...staff.data, lastSignInAt: new Date().toISOString() });
  await setStaffSession(staff);
  await logEvent("staff_signed_in", { ok: true });
  redirect("/admin/communications");
}

/** Signs out on every device (bumps the session version). */
export async function staffSignOut(): Promise<void> {
  const staff = await getStaff();
  if (staff) await store().update("staff", staff.id, { ...staff.data, sessionVersion: staff.data.sessionVersion + 1 });
  await clearStaffSession();
  redirect("/admin/sign-in");
}

/** "Send test to me": fires the event with sample data to the signed-in staff member, across its channels. */
export async function sendTestEvent(form: FormData): Promise<void> {
  const staff = await getStaff();
  if (!staff) redirect("/admin/sign-in");
  const key = String(form.get("event") ?? "");
  const company = String(form.get("company") ?? "group");
  if (!eventDef(key) || !TEMPLATES[key] || !isBrandCompany(company)) redirect("/admin/communications?tested=invalid");
  const results = await emit(key, { to: { email: staff.data.email }, data: TEMPLATES[key].sample, company, test: true });
  await logEvent("staff_test_event", { event: key, channels: results.length });
  const summary = results.map((r) => `${r.channel}:${r.status}`).join(",");
  redirect(`/admin/communications?event=${encodeURIComponent(key)}&company=${company}&tested=${encodeURIComponent(summary)}#qa`);
}
