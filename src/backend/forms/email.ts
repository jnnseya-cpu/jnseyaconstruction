import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import { mailboxes } from "@/shared/content/settings";
import { logEvent } from "./log";
import { overLimit } from "./ratelimit";

/**
 * Transactional email (section 6). SMTP through the provider configured in
 * SMTP_URL (SPF, DKIM and DMARC are set on the sending domain at WEB-13).
 * Without SMTP_URL in development, messages are written to ./storage/outbox.
 * Failed sends are retried 3 times, then logged and alerted (rule 6).
 */

export interface Email {
  to: string;
  subject: string;
  text: string;
  /** Branded HTML version (src/backend/events/branding.ts); text stays as the fallback. */
  html?: string;
  replyTo?: string;
}

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;

async function deliver(msg: Email) {
  const from = process.env.EMAIL_FROM || `Nseya Group Construction <${mailboxes.contact}>`;
  if (process.env.SMTP_URL) {
    // Short timeouts so three attempts finish well inside the function limit.
    transport ??= nodemailer.createTransport({
      url: process.env.SMTP_URL,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    await transport.sendMail({ from, ...msg });
    return;
  }
  if (process.env.NODE_ENV === "production") throw new Error("SMTP_URL not configured");
  const dir = path.resolve(process.cwd(), "storage", "outbox");
  await fs.mkdir(dir, { recursive: true });
  const name = `${new Date().toISOString().replace(/[:.]/g, "-")}-${Math.random().toString(36).slice(2, 8)}.txt`;
  await fs.writeFile(path.join(dir, name), `From: ${from}\nTo: ${msg.to}\nSubject: ${msg.subject}\n${msg.replyTo ? `Reply-To: ${msg.replyTo}\n` : ""}\n${msg.text}\n`);
  if (msg.html) await fs.writeFile(path.join(dir, name.replace(/\.txt$/, ".html")), msg.html);
}

/**
 * `toVisitor`: the address was typed into a public form, so it may not be the
 * sender's own. Those emails are limited per recipient (abuse protection: stops
 * the forms being used to send mail in our name to someone else's inbox).
 */
export async function sendEmail(msg: Email, context: string, opts: { toVisitor?: boolean } = {}): Promise<boolean> {
  if (!msg.to) {
    await logEvent("email_skipped", { context, reason: "no recipient configured" });
    return false;
  }
  if (opts.toVisitor && (await overLimit("email-to", msg.to))) {
    await logEvent("email_skipped", { context, reason: "recipient rate limit" });
    return false;
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await deliver(msg);
      return true;
    } catch (err) {
      if (attempt === 3) {
        // No personal data in logs (NF-08): context and error class only.
        await logEvent("email_failed", { context, ...smtpErrorDetail(err) }, { alertOnRepeat: true });
        return false;
      }
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
  return false;
}

/**
 * SMTP failure detail that carries no personal data: the error class,
 * nodemailer's code (EAUTH, ECONNECTION, ETIMEDOUT, EENVELOPE, EMESSAGE),
 * the SMTP command and the server's numeric reply code.
 */
export function smtpErrorDetail(err: unknown): Record<string, string | number> {
  const e = (err ?? {}) as { name?: unknown; code?: unknown; command?: unknown; responseCode?: unknown; message?: unknown };
  const detail: Record<string, string | number> = { error: typeof e.name === "string" ? e.name : "unknown" };
  if (typeof e.code === "string") detail.code = e.code;
  if (typeof e.command === "string") detail.command = e.command;
  if (typeof e.responseCode === "number") detail.responseCode = e.responseCode;
  if (e.message === "SMTP_URL not configured") detail.code = "NO_SMTP_URL";
  return detail;
}

/**
 * Salutation for emails to an address typed into a public form. The name is used
 * only when it looks like a name, so the form cannot be used to put links or
 * other text into an email signed by our domain.
 */
export function greeting(name: string | undefined | null): string {
  const n = (name ?? "").trim().replace(/\s+/g, " ");
  // A dot only after an initial ("J. Smith"), never inside a word, so no domain name ("pay-here.com") gets through.
  const looksLikeName = /^[\p{L}][\p{L}\p{M} .'’-]{0,59}$/u.test(n) && !/\.\S/.test(n) && n.split(" ").length <= 4;
  return looksLikeName ? `Dear ${n},` : "Hello,";
}

/** A short label typed by a visitor (such as a role), or the fallback when it is not plain text. */
export function plainLabel(text: string | undefined | null, fallback: string): string {
  const t = (text ?? "").trim().replace(/\s+/g, " ");
  return t && t.length <= 80 && /^[\p{L}\p{N}\p{M} &(),.'’/-]+$/u.test(t) && !/www\.|https?:|\.[a-z]{2,}\b/i.test(t) ? t : fallback;
}

export const inbox = {
  group: () => process.env.INBOX_GROUP || mailboxes.contact,
  consultancy: () => process.env.INBOX_CONSULTANCY || process.env.INBOX_GROUP || mailboxes.contact,
  etablix: () => process.env.INBOX_ETABLIX || process.env.INBOX_GROUP || mailboxes.contact,
  construction: () => process.env.INBOX_CONSTRUCTION || process.env.INBOX_GROUP || mailboxes.contact,
  supplyChain: () => process.env.INBOX_SUPPLY_CHAIN || mailboxes.suppliers,
  people: () => process.env.INBOX_PEOPLE || mailboxes.careers,
  alerts: () => process.env.INBOX_ALERTS || mailboxes.justin,
};
