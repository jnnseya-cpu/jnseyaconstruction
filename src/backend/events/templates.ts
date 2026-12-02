import "server-only";
import { greeting, plainLabel } from "@/backend/forms/email";

/**
 * Message templates, one per catalogue event (src/shared/events/catalogue.ts).
 *
 * Each returns the email subject and body (plain text; the engine adds the
 * branded HTML version and the legal footer) and a short version for in-app,
 * SMS, WhatsApp and push. `sample` is preview data for the staff dashboard.
 * Staff alerts take a pre-built subject and body from the caller, because
 * they list form fields.
 *
 * Names typed into public forms go through greeting()/plainLabel(), so a form
 * cannot be used to put links or other text into an email signed by our domain.
 */

export type EventData = Record<string, string | undefined>;
export interface Rendered {
  subject: string;
  text: string;
  short: string;
}
export interface Template {
  render: (d: EventData) => Rendered;
  sample: EventData;
}

const v = (d: EventData, k: string) => d[k] ?? "";

export const APPLICATION_NEXT_STEPS = `What happens next
1. Received: we have your application (this email).
2. Shortlisted: we email you if you are shortlisted for a short phone call.
3. Interview: we invite you to an interview or a site visit.
4. Outcome: we email you with our decision.
We reply to every applicant within five working days, and decide within four weeks of applying.`;

/** Staff alerts: subject and body built by the caller from the submitted fields. */
const staffAlert = (sample: EventData): Template => ({
  render: (d) => ({ subject: v(d, "subject"), text: v(d, "body"), short: v(d, "subject") }),
  sample,
});

export const TEMPLATES: Record<string, Template> = {
  /* ---------- Enquiries ---------- */
  "enquiry.received": {
    render: (d) => ({
      subject: `Your enquiry is with us: ${v(d, "ref")}`,
      text: `${greeting(d.name)}\n\nThank you — your enquiry is with us. A named director will reply by the end of the next working day. Your reference is ${v(d, "ref")}.\n\nIf you need to add anything, reply to this email and keep the reference in the subject line.`,
      short: `Your enquiry ${v(d, "ref")} is with us. A named director replies by the end of the next working day.`,
    }),
    sample: { name: "Sam Taylor", ref: "NSY-2026-0001" },
  },
  "enquiry.alert": staffAlert({ subject: "[NSY-2026-0001] A project I want to discuss – Nseya Consultancy", body: "Reference: NSY-2026-0001\nCompany wanted: Nseya Consultancy\nName: Sam Taylor\nEmail: sam@example.org\n\nSubstation civils for a 5 MW site near Coventry." }),
  "diagnostic.received": {
    render: (d) => ({
      subject: `We have your Site Systems Diagnostic request: ${v(d, "ref")}`,
      text: `${greeting(d.name)}\n\nThank you for asking ETABLIX for a Site Systems Diagnostic call. Your reference number is ${v(d, "ref")}.\n\nWe reply within one working day to arrange a time.${d.bookingUrl ? `\n\nYou can also choose a time now: ${d.bookingUrl}` : ""}`,
      short: `Your diagnostic request ${v(d, "ref")} is with ETABLIX. We reply within one working day.`,
    }),
    sample: { name: "Sam Taylor", ref: "DIA-2026-0001" },
  },
  "diagnostic.alert": staffAlert({ subject: "[DIA-2026-0001] ETABLIX diagnostic: Data centre, peak 400, fit 5/6", body: "Reference: DIA-2026-0001\nName: Sam Taylor\nWorkforce peak: 400" }),
  "contact.received": {
    render: (d) => ({
      subject: `We have your message: ${v(d, "ref")}`,
      text: `${greeting(d.name)}\n\nThank you for your message. Your reference number is ${v(d, "ref")}. We reply within one working day.`,
      short: `Your message ${v(d, "ref")} is with us. We reply within one working day.`,
    }),
    sample: { name: "Sam Taylor", ref: "GEN-2026-0001" },
  },
  "contact.alert": staffAlert({ subject: "[GEN-2026-0001] General contact from Sam Taylor", body: "Reference: GEN-2026-0001\nName: Sam Taylor\nEmail: sam@example.org\n\nCan you price groundworks for a school extension?" }),

  /* ---------- Careers ---------- */
  "application.received": {
    render: (d) => ({
      subject: `We have your application: ${v(d, "ref")}`,
      text: `${greeting(d.name)}\n\nThank you for applying for ${plainLabel(d.role, "a role with us")}. Your reference number is ${v(d, "ref")}.\n\n${APPLICATION_NEXT_STEPS}\n\nIf you need any adjustments for an interview, reply to this email and tell us.`,
      short: `We have your application ${v(d, "ref")}. We reply within five working days.`,
    }),
    sample: { name: "Alex Morgan", ref: "APP-2026-0001", role: "Trainee document controller (apprenticeship)" },
  },
  "application.alert": staffAlert({ subject: "[APP-2026-0001] New application: Trainee document controller", body: "Reference: APP-2026-0001\nName: Alex Morgan\nEmail: alex@example.org" }),
  "application.status": {
    render: (d) => ({
      subject: `Your application ${v(d, "ref")}: ${d.stage === "received" ? "received" : "update"}`,
      text: `${greeting(d.name)}\n\n${v(d, "stageText")}\n\nRole: ${plainLabel(d.role, "your application")}\nReference: ${v(d, "ref")}`,
      short: `Update on your application ${v(d, "ref")}: please check your email.`,
    }),
    sample: { name: "Alex Morgan", ref: "APP-2026-0001", role: "Trainee document controller", stage: "shortlisted", stageText: "Good news: you are on our shortlist. We will call you soon for a short chat." },
  },
  "talentpool.registered": {
    render: (d) => ({
      subject: `You are in our talent pool: ${v(d, "ref")}`,
      text: `${greeting(d.name)}\n\nThank you for registering your interest. Your reference is ${v(d, "ref")}.\n\nWe will contact you when a role opens that matches what you chose. We keep your details for 12 months. To keep them for another 12 months, use this link at any time:\n${v(d, "renewUrl")}\n\nIf you do nothing, we delete your details after 12 months.`,
      short: `You are in our talent pool (${v(d, "ref")}).`,
    }),
    sample: { name: "Alex Morgan", ref: "TAL-2026-0001", renewUrl: "https://www.nseyagroup.com/careers/talent-pool/renew?token=example" },
  },
  "talentpool.alert": staffAlert({ subject: "[TAL-2026-0001] Talent pool registration", body: "Reference: TAL-2026-0001\nRoutes: graduate\nAreas: project controls" }),
  "jobalert.subscribed": {
    render: (d) => ({
      subject: "Job alerts from Nseya Group Construction",
      text: `You will get an email when we open a new role of the type you chose.\n\nTo stop these emails at any time:\n${v(d, "unsubscribeUrl")}`,
      short: "Job alerts are on.",
    }),
    sample: { unsubscribeUrl: "https://www.nseyagroup.com/careers/alerts/unsubscribe?token=example" },
  },

  /* ---------- Suppliers ---------- */
  "supplier.draft_started": {
    render: (d) => ({
      subject: "Your supplier application: link to continue",
      text: `Thank you for starting your supplier application with Nseya Group Construction.\n\nYour progress is saved after each step. To continue at any time in the next ${v(d, "days")} days, use this link:\n\n${v(d, "resumeUrl")}\n\nKeep this link private: anyone with it can see and change your application.`,
      short: "Your supplier application is saved. Use the emailed link to continue.",
    }),
    sample: { days: "30", resumeUrl: "https://www.nseyagroup.com/suppliers/apply?resume=example" },
  },
  "supplier.application_received": {
    render: (d) => ({
      subject: `Supplier application received: ${v(d, "ref")}`,
      text: `${greeting(d.name)}\n\nThank you for applying to join the Nseya Group Construction supply chain. Your reference number is ${v(d, "ref")}.\n\nStatus: ${v(d, "status")}.\n\nWhat happens next: our supply-chain coordinator checks your evidence and references, normally within 10 working days, and emails you the decision with the reason. You can see your status and keep your documents up to date at ${v(d, "accountUrl")}.\n\nWe never ask for bank details by email. After approval we request them through your signed-in supplier account and confirm them by phone on a number we already hold.`,
      short: `Application ${v(d, "ref")} received. Decision normally within 10 working days.`,
    }),
    sample: { name: "Chris Patel", ref: "SUP-2026-0001", status: "Applied", accountUrl: "https://www.nseyagroup.com/suppliers/account" },
  },
  "supplier.application_alert": staffAlert({ subject: "[SUP-2026-0001] New supplier application: Example Groundworks Ltd", body: "Reference: SUP-2026-0001\nBusiness: Example Groundworks Ltd\nAll automatic checks passed." }),
  "supplier.document_expiring": {
    render: (d) => ({
      subject: `${v(d, "document")} expires in ${v(d, "days")} day${d.days === "1" ? "" : "s"} (${v(d, "ref")})`,
      text: `${greeting(d.name)}\n\nYour ${v(d, "documentInSentence")} on our records expires on ${v(d, "expiry")}.\n\nPlease upload the renewed document before then: ${v(d, "accountUrl")}\n\n${v(d, "consequence")}`,
      short: `Nseya: your ${v(d, "documentInSentence")} expires on ${v(d, "expiry")}. Upload the renewal at ${v(d, "accountUrl")}`,
    }),
    sample: {
      name: "Chris Patel",
      ref: "SUP-2026-0001",
      document: "Public liability insurance",
      documentInSentence: "public liability insurance",
      days: "30",
      expiry: "2027-01-31",
      accountUrl: "https://www.nseyagroup.com/suppliers/account",
      consequence: "If a required document expires, you are suspended from new awards until it is replaced.",
    },
  },
  "supplier.document_renewed_alert": staffAlert({ subject: "[SUP-2026-0001] Document renewed: Public liability insurance", body: "Example Groundworks Ltd uploaded a renewed Public liability insurance, expiring 2028-01-31." }),
  "supplier.suspended": {
    render: (d) => ({
      subject: `Action needed: expired document (${v(d, "ref")})`,
      text: `${greeting(d.name)}\n\nA document on our records has expired, so we cannot offer you new work until it is replaced. Upload the renewed document here: ${v(d, "accountUrl")}`,
      short: `Nseya: a document has expired, so we cannot offer you new work until it is replaced. Upload it at ${v(d, "accountUrl")}`,
    }),
    sample: { name: "Chris Patel", ref: "SUP-2026-0001", accountUrl: "https://www.nseyagroup.com/suppliers/account" },
  },
  "supplier.suspended_alert": staffAlert({ subject: "[SUP-2026-0001] Suspended from new awards: expired document", body: "Example Groundworks Ltd has an expired document: Public liability insurance." }),
  "supplier.order_blocked": {
    render: (d) => ({
      subject: `Action needed: ticket expired (${v(d, "ref")})`,
      text: `${greeting(d.name)}\n\nWe cannot offer you orders for this work until a valid ticket is on our records:\n${v(d, "items")}\n\nUpload it here: ${v(d, "accountUrl")}`,
      short: `Nseya: a ticket is missing or expired, so some orders are blocked. Upload it at ${v(d, "accountUrl")}`,
    }),
    sample: { name: "Chris Patel", ref: "SUP-2026-0001", items: "- Waste removal: upload a valid waste carrier registration", accountUrl: "https://www.nseyagroup.com/suppliers/account" },
  },
  "supplier.order_blocked_alert": staffAlert({ subject: "[SUP-2026-0001] Blocked from orders: ticket missing or expired", body: "Example Groundworks Ltd can no longer receive orders for:\n- Waste removal: waste carrier registration expired" }),

  /* ---------- Newsletter ---------- */
  "newsletter.confirm": {
    render: (d) => ({
      subject: "Please confirm your subscription",
      text: `Please confirm you want field notes from Nseya Group Construction by opening this link:\n\n${v(d, "confirmUrl")}\n\nIf you did not ask for this, ignore this email and we will delete your address within 30 days.`,
      short: "Confirm your Nseya field notes subscription from the email we sent.",
    }),
    sample: { confirmUrl: "https://www.nseyagroup.com/newsletter/confirm?token=example" },
  },

  /* ---------- Security and access ---------- */
  "supplier.signin_link": {
    render: (d) => ({
      subject: "Your sign-in link",
      text: `Use this link to sign in to your Nseya supplier account. It works once and expires in ${v(d, "minutes")} minutes.\n\n${v(d, "signinUrl")}\n\nIf you did not ask for this, you can ignore this email.`,
      short: "Your Nseya supplier sign-in link is in your email.",
    }),
    sample: { minutes: "15", signinUrl: "https://www.nseyagroup.com/suppliers/account/verify?token=example" },
  },
  "staff.signin_link": {
    render: (d) => ({
      subject: "Your staff sign-in link",
      text: `Use this link to sign in to the Nseya staff area. It works once and expires in ${v(d, "minutes")} minutes.\n\n${v(d, "signinUrl")}\n\nIf you did not ask for this, someone may be trying your address: you can ignore this email.`,
      short: "Your Nseya staff sign-in link is in your email.",
    }),
    sample: { minutes: "15", signinUrl: "https://www.nseyagroup.com/admin/sign-in/verify?token=example" },
  },

  /* ---------- System ---------- */
  "system.alert": staffAlert({ subject: "Website alert: form_failed (FM-01)", body: '{\n  "event": "form_failed",\n  "context": "FM-01",\n  "error": "Error"\n}' }),
};
