/**
 * Communication event catalogue: every message the website sends, in one place.
 * One event fans out to its channels (email, in-app, SMS, WhatsApp, push).
 * The backend engine (src/backend/events) renders and delivers; the staff
 * dashboard (/admin/communications) reads this list, so they cannot drift apart.
 *
 * Channels: email is live (SMTP). In-app is live (supplier account, staff
 * dashboard). SMS, WhatsApp and push are built and recorded in sandbox until a
 * provider is connected (no new supplier yet: decision of 2 Dec 2026).
 */

export type Channel = "email" | "inapp" | "sms" | "whatsapp" | "push";
export const CHANNELS: Channel[] = ["email", "inapp", "sms", "whatsapp", "push"];
export const LIVE_CHANNELS: Channel[] = ["email", "inapp"];

export type Audience = "visitor" | "applicant" | "subscriber" | "supplier" | "staff";
export type Severity = "info" | "success" | "warning" | "critical";
export type BrandCompany = "group" | "consultancy" | "etablix" | "construction";

export interface EventDef {
  key: string;
  category: string;
  title: string;
  audience: Audience;
  severity: Severity;
  /** Channels the event fires on by default. */
  channels: Channel[];
  /** Cannot be switched off by the recipient (security, compliance, transactional). */
  mandatory: boolean;
  /** Form or spec reference, for traceability. */
  ref?: string;
}

const e = (key: string, category: string, title: string, audience: Audience, severity: Severity, channels: Channel[], mandatory: boolean, ref?: string): EventDef => ({
  key,
  category,
  title,
  audience,
  severity,
  channels,
  mandatory,
  ref,
});

export const CATEGORIES = ["Enquiries", "Careers", "Suppliers", "Newsletter", "Security and access", "System"] as const;

export const EVENTS: EventDef[] = [
  // Enquiries
  e("enquiry.received", "Enquiries", "Enquiry acknowledged", "visitor", "info", ["email"], false, "FM-01"),
  e("enquiry.alert", "Enquiries", "New enquiry (staff)", "staff", "info", ["email", "inapp"], true, "FM-01"),
  e("diagnostic.received", "Enquiries", "Diagnostic request acknowledged", "visitor", "info", ["email"], false, "FM-02"),
  e("diagnostic.alert", "Enquiries", "New diagnostic request (staff)", "staff", "info", ["email", "inapp"], true, "FM-02"),
  e("contact.received", "Enquiries", "Message acknowledged", "visitor", "info", ["email"], false, "FM-05"),
  e("contact.alert", "Enquiries", "New general message (staff)", "staff", "info", ["email", "inapp"], true, "FM-05"),

  // Careers
  e("application.received", "Careers", "Application acknowledged", "applicant", "info", ["email"], false, "FM-04"),
  e("application.alert", "Careers", "New application (staff)", "staff", "info", ["email", "inapp"], true, "FM-04"),
  e("application.status", "Careers", "Application status update", "applicant", "info", ["email", "sms"], false, "FM-04"),
  e("talentpool.registered", "Careers", "Talent pool registration", "applicant", "success", ["email"], false, "CR-09"),
  e("talentpool.alert", "Careers", "Talent pool registration (staff)", "staff", "info", ["email", "inapp"], true, "CR-09"),
  e("jobalert.subscribed", "Careers", "Job alerts switched on", "subscriber", "success", ["email"], false, "CR-05"),

  // Suppliers
  e("supplier.draft_started", "Suppliers", "Application started: link to continue", "supplier", "info", ["email"], true, "FM-03"),
  e("supplier.application_received", "Suppliers", "Supplier application acknowledged", "supplier", "info", ["email", "inapp"], true, "FM-03"),
  e("supplier.application_alert", "Suppliers", "New supplier application (staff)", "staff", "info", ["email", "inapp"], true, "FM-03"),
  e("supplier.document_expiring", "Suppliers", "Document expiring", "supplier", "warning", ["email", "inapp", "sms", "whatsapp"], false, "SC-04"),
  e("supplier.document_renewed_alert", "Suppliers", "Document renewed (staff)", "staff", "success", ["email", "inapp"], true, "SC-03"),
  e("supplier.suspended", "Suppliers", "Suspended from new awards", "supplier", "critical", ["email", "inapp", "sms", "whatsapp"], true, "SC-04"),
  e("supplier.suspended_alert", "Suppliers", "Supplier suspended (staff)", "staff", "warning", ["email", "inapp"], true, "SC-04"),
  e("supplier.order_blocked", "Suppliers", "Blocked from orders: ticket missing", "supplier", "critical", ["email", "inapp", "sms", "whatsapp"], true, "SC-05"),
  e("supplier.order_blocked_alert", "Suppliers", "Supplier blocked from orders (staff)", "staff", "warning", ["email", "inapp"], true, "SC-05"),

  // Newsletter
  e("newsletter.confirm", "Newsletter", "Confirm subscription", "subscriber", "info", ["email"], true, "FM-06"),

  // Security and access
  e("supplier.signin_link", "Security and access", "Supplier sign-in link", "supplier", "info", ["email"], true, "SC-03"),
  e("staff.signin_link", "Security and access", "Staff sign-in link", "staff", "info", ["email"], true),

  // System
  e("system.alert", "System", "Website alert: repeated failure", "staff", "critical", ["email", "inapp", "sms", "push"], true, "NF-08"),
];

export const eventDef = (key: string): EventDef | undefined => EVENTS.find((d) => d.key === key);
