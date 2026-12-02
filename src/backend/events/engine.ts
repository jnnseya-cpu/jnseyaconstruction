import "server-only";
import { createHash } from "node:crypto";
import { sendEmail } from "@/backend/forms/email";
import { logEvent } from "@/backend/forms/log";
import { store, type StoredRecord } from "@/backend/forms/store";
import { CHANNELS, LIVE_CHANNELS, eventDef, type BrandCompany, type Channel, type EventDef } from "@/shared/events/catalogue";
import { renderEmailHtml, textSignature } from "./branding";
import { TEMPLATES, type EventData } from "./templates";

/**
 * The communication event engine. One call, emit(), fans an event out across
 * its catalogue channels, respects the recipient's channel preferences
 * (mandatory events ignore them), and records every event × channel ×
 * recipient as a delivery for the staff dashboard (kept 90 days).
 *
 *   email     live (SMTP), branded HTML + plain text
 *   inapp     live: supplier account feed (supplierId) or staff dashboard feed
 *   sms       sandbox: recorded, not sent, until a provider is connected
 *   whatsapp  sandbox
 *   push      sandbox
 */

export type DeliveryStatus = "sent" | "failed" | "sandbox" | "skipped";

export interface Delivery {
  event: string;
  channel: Channel;
  /** Masked recipient (e.g. j***@nseyagroup.com, +44 •••• 101): enough to recognise, not to harvest. */
  to: string;
  status: DeliveryStatus;
  provider: string;
  reason?: string;
  company: BrandCompany;
  test: boolean;
}

export interface Notification {
  audience: "supplier" | "staff";
  supplierId?: string;
  event: string;
  title: string;
  body: string;
  severity: string;
  readAt?: string;
}

export interface Recipient {
  email?: string;
  phone?: string;
  /** Supplier record id, for the in-app feed in the supplier account. */
  supplierId?: string;
}

export interface EmitOptions {
  to: Recipient;
  data: EventData;
  company?: BrandCompany;
  replyTo?: string;
  /** The email address was typed into a public form: per-recipient limit applies. */
  toVisitor?: boolean;
  /** A test fired from the dashboard: marked as such in the delivery log. */
  test?: boolean;
  /** Restrict to these channels (dashboard tests); default: the catalogue's channels. */
  only?: Channel[];
}

const DELIVERY_DAYS = 90;
const NOTIFICATION_DAYS = 180;

export const maskEmail = (email: string) => {
  const [user, domain] = email.split("@");
  return domain ? `${user.slice(0, 1)}***@${domain}` : "***";
};
export const maskPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 4 ? `•••• ${digits.slice(-3)}` : "••••";
};

export const prefsRef = (email: string) => createHash("sha256").update(email.trim().toLowerCase()).digest("hex");

/** Channels the recipient has switched off (only honoured for non-mandatory events). */
export async function channelsOff(email: string | undefined): Promise<Channel[]> {
  if (!email) return [];
  const rec = await store().findByRef<{ off: Channel[] }>("comm_prefs", prefsRef(email));
  return rec?.data.off ?? [];
}

export async function setChannelsOff(email: string, off: Channel[]) {
  const valid = off.filter((c): c is Channel => (CHANNELS as string[]).includes(c) && c !== "email" && c !== "inapp");
  const s = store();
  const rec = await s.findByRef<{ off: Channel[] }>("comm_prefs", prefsRef(email));
  if (rec) await s.update("comm_prefs", rec.id, { off: valid });
  else await s.insert("comm_prefs", { off: valid }, { ref: prefsRef(email) });
}

async function record(d: Delivery) {
  try {
    await store().insert("delivery", d, { expiresAt: new Date(Date.now() + DELIVERY_DAYS * 86400_000) });
  } catch {
    /* the delivery log must never break a send */
  }
}

/** Fires one event. Returns the delivery results, one per channel. */
export async function emit(key: string, opts: EmitOptions): Promise<Delivery[]> {
  const def: EventDef | undefined = eventDef(key);
  const tpl = TEMPLATES[key];
  if (!def || !tpl) throw new Error(`Unknown event ${key}`);
  const company: BrandCompany = opts.company ?? "group";
  const rendered = tpl.render(opts.data);
  const internal = def.audience === "staff";
  const off = def.mandatory ? [] : await channelsOff(opts.to.email);
  const channels = def.channels.filter((c) => !opts.only || opts.only.includes(c));
  const results: Delivery[] = [];

  for (const channel of channels) {
    const base = { event: key, channel, company, test: !!opts.test };
    if (off.includes(channel)) {
      results.push({ ...base, to: opts.to.email ? maskEmail(opts.to.email) : "-", status: "skipped", provider: "preference", reason: "switched off by recipient" });
      continue;
    }
    if (channel === "email") {
      if (!opts.to.email) {
        results.push({ ...base, to: "-", status: "skipped", provider: "smtp", reason: "no email address" });
        continue;
      }
      const text = internal ? rendered.text : `${rendered.text}${textSignature(company)}`;
      const html = renderEmailHtml({ company, subject: rendered.subject, text: rendered.text, internal });
      const subject = opts.test ? `[Test] ${rendered.subject}` : rendered.subject;
      const ok = await sendEmail({ to: opts.to.email, subject, text, html, replyTo: opts.replyTo }, key, { toVisitor: opts.toVisitor });
      results.push({ ...base, to: maskEmail(opts.to.email), status: ok ? "sent" : "failed", provider: process.env.SMTP_URL ? "smtp" : "outbox", reason: ok ? undefined : "see email_failed / email_skipped in the event log" });
      continue;
    }
    if (channel === "inapp") {
      // Tests from the dashboard land in the staff feed, so every channel can be checked.
      const audience = internal || opts.test ? "staff" : opts.to.supplierId ? "supplier" : null;
      if (!audience) {
        results.push({ ...base, to: "-", status: "skipped", provider: "inapp", reason: "no account to show it in" });
        continue;
      }
      try {
        await store().insert<Notification>(
          "notification",
          { audience, supplierId: opts.to.supplierId, event: key, title: rendered.subject, body: rendered.short, severity: def.severity },
          { expiresAt: new Date(Date.now() + NOTIFICATION_DAYS * 86400_000) },
        );
        results.push({ ...base, to: audience === "staff" ? "staff dashboard" : "supplier account", status: "sent", provider: "inapp" });
      } catch {
        results.push({ ...base, to: audience, status: "failed", provider: "inapp" });
      }
      continue;
    }
    // sms, whatsapp, push: built and recorded; no provider connected yet.
    const target = opts.test ? "test recipient" : channel === "push" ? (internal ? "staff devices" : "-") : opts.to.phone ? maskPhone(opts.to.phone) : null;
    if (!target || target === "-") {
      results.push({ ...base, to: "-", status: "skipped", provider: "sandbox", reason: channel === "push" ? "no device registered" : "no mobile number" });
      continue;
    }
    results.push({ ...base, to: target, status: "sandbox", provider: "sandbox", reason: `${channel} provider not connected: recorded, not sent` });
  }

  for (const r of results) await record(r);
  const failed = results.filter((r) => r.status === "failed").length;
  if (failed) await logEvent("event_delivery_failed", { event: key, failed });
  return results;
}

/** Preview for the dashboard: exactly what a recipient receives, with sample data. */
export function preview(key: string, company: BrandCompany = "group") {
  const def = eventDef(key);
  const tpl = TEMPLATES[key];
  if (!def || !tpl) return null;
  const r = tpl.render(tpl.sample);
  const internal = def.audience === "staff";
  return {
    def,
    subject: r.subject,
    short: r.short,
    text: internal ? r.text : `${r.text}${textSignature(company)}`,
    html: renderEmailHtml({ company, subject: r.subject, text: r.text, internal }),
  };
}

export const isLive = (c: Channel) => LIVE_CHANNELS.includes(c);

export type DeliveryRecord = StoredRecord<Delivery>;
