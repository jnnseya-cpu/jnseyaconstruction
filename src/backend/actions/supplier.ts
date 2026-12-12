"use server";

import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { siteUrl } from "@/shared/cms";
import { docTypeLabels, statusLabels } from "@/shared/suppliers/catalogue";
import { automaticChecks } from "@/shared/suppliers/checks";
import { lookupCompany } from "@/backend/suppliers/companiesHouse";
import { clearSupplierSession, hashToken, newToken, setSupplierSession } from "@/backend/suppliers/auth";
import { getSignedInSupplier, loadDraft } from "@/backend/suppliers/data";
import type { SupplierDoc, SupplierDraftData, SupplierRecord } from "@/shared/suppliers/model";
import { businessTypeLabel, isRegisteredBusiness } from "@/shared/suppliers/catalogue";
import { checkWasteCarrier } from "@/backend/suppliers/environmentAgency";
import { daysUntil, normaliseCompanyNumber, skipsHealthAndSafety } from "@/shared/suppliers/rules";
import { computeOrderGates, gateSummary, normaliseWasteCarrierNumber, suspendingExpired, ticketForDocType, tickets, type TicketAnswers } from "@/shared/suppliers/tickets";
import { emit, setChannelsOff } from "@/backend/events/engine";
import { inbox } from "@/backend/forms/email";
import { logEvent } from "@/backend/forms/log";
import { clientIp, overLimit } from "@/backend/forms/ratelimit";
import { isSpam } from "@/backend/forms/spam";
import { nextReference, store } from "@/backend/forms/store";
import type { FieldErrors, FormState } from "@/shared/forms/types";
import { removeObject } from "@/backend/forms/blob";
import { hasUpload, takeUpload } from "@/backend/forms/uploads";
import { consent, email, formToObject, phone, req, zodErrors } from "@/shared/forms/validate";

/*
 * FM-03 Supplier and subcontractor registration (SC-02) and the supplier
 * account (SC-03).
 *
 * Retention (section 9): supplier records are kept while active plus 6 years.
 * Active records carry expiresAt = null; when a supplier is closed or not
 * approved, the supply-chain coordinator sets expiresAt to closure + 6 years
 * and the daily job deletes it after that. Drafts expire after 30 days.
 * Bank details are never collected here (section 5b).
 */

const DRAFT_DAYS = 30;
const LOGIN_MINUTES = 15;


/* ---------------- Start ---------------- */

const startSchema = z.object({ email, consent });

const START_SENT = "Check your email. We have sent you a private link to start your application. It works for 30 days, so you can stop and finish later.";

/**
 * The application continues only from the link emailed to the address, which
 * proves the supplier controls it: nobody can register a firm under someone
 * else's email (that would also capture their later sign-in links).
 */
export async function startApplication(_prev: FormState, form: FormData): Promise<FormState> {
  const values = formToObject(form);
  if (await isSpam(form, await clientIp())) return { status: "success", message: START_SENT };
  const parsed = startSchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: zodErrors(parsed.error), values };
  const { token, hash } = newToken();
  try {
    await store().insert<SupplierDraftData>(
      "supplier_draft",
      { email: parsed.data.email, step: 1, documents: [] },
      { ref: hash, expiresAt: new Date(Date.now() + DRAFT_DAYS * 86400_000) },
    );
    await emit("supplier.draft_started", {
      to: { email: parsed.data.email },
      data: { days: String(DRAFT_DAYS), resumeUrl: `${siteUrl()}/suppliers/apply?resume=${token}` },
      toVisitor: true,
    });
    await logEvent("supplier_draft_started", { form: "FM-03" });
  } catch (err) {
    await logEvent("form_failed", { form: "FM-03", context: "FM-03 start", error: err instanceof Error ? err.name : "unknown" }, { alertOnRepeat: true });
    return { status: "error", values, message: "Sorry, we could not start your application. Please try again." };
  }
  return { status: "success", message: START_SENT };
}

/* ---------------- Step helpers ---------------- */

const isoDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date, like 2027-03-31");
const futureDate = (label: string) =>
  isoDate.refine((v) => daysUntil(v) >= 0, `The ${label} expiry date must be in the future. Upload a current certificate.`);
const arr = (min: number, message: string) => z.array(z.string().max(200)).min(min, message);

const parseMoney = (v: unknown) => {
  if (typeof v !== "string" || !v.trim()) return undefined;
  const n = Number(v.replace(/[£,\s]/g, ""));
  return Number.isFinite(n) ? n : NaN;
};
const money = (label: string) =>
  z.preprocess(parseMoney, z.number({ error: `Enter the ${label} limit in pounds, like 10000000` }).positive(`Enter the ${label} limit in pounds`).max(1e10));

/**
 * Files claimed during a step that is then rejected, or replaced by a new upload,
 * have no record pointing at them, so the retention job would never delete them.
 * Remove them here. Failures are logged, never shown to the supplier.
 */
async function removeUnreferenced(keep: SupplierDoc[], candidates: SupplierDoc[]) {
  const kept = new Set(keep.map((d) => d.file.id));
  for (const d of candidates) {
    if (kept.has(d.file.id)) continue;
    try {
      await removeObject("files", d.file.id);
    } catch (err) {
      await logEvent("file_cleanup_failed", { context: "supplier step", error: err instanceof Error ? err.name : "unknown" });
    }
  }
}

function putDoc(docs: SupplierDoc[], doc: SupplierDoc) {
  return [...docs.filter((d) => d.type !== doc.type), doc];
}

async function handleUpload(form: FormData, field: string, type: string, expiry: string | undefined, errors: FieldErrors): Promise<SupplierDoc | undefined> {
  const saved = await takeUpload(form, field, "document");
  if (!saved) return undefined;
  if ("error" in saved) {
    errors[field] = saved.error;
    return undefined;
  }
  return { id: randomUUID(), type, label: docTypeLabels[type] ?? type, expiry, file: saved, uploadedAt: new Date().toISOString() };
}

const has = (docs: SupplierDoc[], type: string) => docs.some((d) => d.type === type && !d.superseded);

/** Form field prefix for a ticket: "waste-carrier" -> "wasteCarrier". */
const ticketField = (id: string) => id.replace(/-(\w)/g, (_m, c: string) => c.toUpperCase());

/**
 * Step 3 ticket groups (Cyber Essentials, waste carrier, SHEA Power, NSI 30):
 * each is optional, since a supplier without a ticket can still register,
 * but once any part is given the number, expiry date and upload are needed.
 * Expired dates are accepted: the ticket is stored and its work is blocked.
 */
async function readTickets(form: FormData, values: Record<string, string | string[]>, previous: TicketAnswers | undefined, docs: SupplierDoc[], errors: FieldErrors) {
  const answers: TicketAnswers = {};
  for (const t of tickets) {
    if (t.id === "constructionline") continue;
    const f = ticketField(t.id);
    const rawNumber = String(values[`${f}Number`] ?? "").trim();
    const rawExpiry = String(values[`${f}Expiry`] ?? "").trim();
    if (!rawNumber && !rawExpiry && !hasUpload(form, `${f}Cert`)) {
      docs = docs.filter((x) => x.type !== t.docType);
      continue;
    }
    let number = rawNumber;
    let expiryNeeded = true;
    if (!rawNumber) errors[`${f}Number`] = `Enter the ${t.numberLabel.toLowerCase()}, or leave this ticket blank`;
    else if (rawNumber.length > 500) errors[`${f}Number`] = `${t.numberLabel} must be 500 characters or fewer`;
    else if (t.id === "waste-carrier") {
      const n = normaliseWasteCarrierNumber(rawNumber);
      if (!n) errors[`${f}Number`] = "Enter a waste carrier number that starts CBDU or CBDL followed by digits, like CBDU123456";
      else {
        number = n.number;
        expiryNeeded = n.tier === "upper";
      }
    }
    let expiry: string | undefined;
    if (rawExpiry) {
      const e = isoDate.safeParse(rawExpiry);
      if (!e.success) errors[`${f}Expiry`] = e.error.issues[0].message;
      else expiry = e.data;
    } else if (expiryNeeded) errors[`${f}Expiry`] = `Enter the ${t.short} expiry date`;
    const doc = await handleUpload(form, `${f}Cert`, t.docType, expiry, errors);
    if (doc) docs = putDoc(docs, doc);
    else if (!has(docs, t.docType) && !errors[`${f}Cert`]) errors[`${f}Cert`] = `Upload your ${t.label}`;
    else if (!doc) docs = docs.map((x) => (x.type === t.docType && !x.superseded ? { ...x, expiry } : x));
    const prev = previous?.[t.id];
    answers[t.id] = { number, expiry, register: prev?.number === number ? prev.register : undefined };
  }
  return { answers, docs };
}

/** Live register check for the waste carrier number, unless it already passed or failed for this number. */
async function refreshWasteCheck(answers: TicketAnswers | undefined): Promise<TicketAnswers | undefined> {
  const w = answers?.["waste-carrier"];
  if (!w?.number || (w.register && w.register.result !== "not-checked")) return answers;
  return { ...answers, "waste-carrier": { ...w, register: await checkWasteCarrier(w.number) } };
}

/* ---------------- Steps 1-5 ---------------- */

const step1 = z.object({
  businessType: z.enum(["limited", "llp", "sole-trader", "partnership"], { error: "Choose what type of business you are" }),
  legalName: req("your business name", 200),
  companyNumber: z.string().trim().max(12).optional().default(""),
  registeredAddress: req("your business address", 400),
  vatNumber: z.string().trim().regex(/^((GB)?\s?\d{3}\s?\d{4}\s?\d{2}(\d{3})?)?$/i, "Enter a VAT number, like GB123456789").optional().transform((v) => v || undefined),
  yearsTrading: z.enum(["under-1", "1-2", "3-5", "6-10", "over-10"], { error: "Choose how long you have been trading" }),
  size: z.enum(["sole", "micro", "small", "medium", "large"], { error: "Choose the size of your business" }),
  contactName: req("the contact person's name", 120),
  contactRole: z.string().trim().max(120).optional().transform((v) => v || undefined),
  phone: phone(true),
  regions: arr(1, "Choose at least one region you cover"),
}).transform((d, ctx) => {
  if (!isRegisteredBusiness(d.businessType)) return { ...d, companyNumber: "" };
  const n = d.companyNumber ? normaliseCompanyNumber(d.companyNumber) : null;
  if (!d.companyNumber) ctx.addIssue({ code: "custom", path: ["companyNumber"], message: "Enter your company number" });
  else if (!n) ctx.addIssue({ code: "custom", path: ["companyNumber"], message: "Enter an 8-character company number, like 12345678 or SC123456" });
  return { ...d, companyNumber: n ?? d.companyNumber };
});

const step2 = z
  .object({
    categories: arr(1, "Choose at least one category"),
    trades: z.array(z.string().max(200)),
    otherTrades: z.string().trim().max(500).optional().transform((v) => v || undefined),
    jobSize: z.enum(["under-25k", "25k-100k", "100k-500k", "over-500k"], { error: "Choose your typical job size" }),
    capacityPeople: z.string().trim().max(200).optional().transform((v) => v || undefined),
    capacityPlant: z.string().trim().max(500).optional().transform((v) => v || undefined),
    capabilities: z.array(z.string().max(100)),
  })
  .refine((d) => d.trades.length > 0 || !!d.otherTrades, { path: ["trades"], message: "Choose at least one trade, or describe your trade under 'Other trades'" });

export async function saveStep(_prev: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("resume") ?? "");
  const step = Number(form.get("step"));
  const intent = String(form.get("intent") ?? "next");
  const rec = await loadDraft(token);
  if (!rec) return { status: "error", message: "This application link has expired or is not valid. Please start again." };
  const draft = rec.data;

  if (intent === "back") {
    await store().update("supplier_draft", rec.id, { ...draft, step: Math.max(1, step - 1) });
    redirect(`/suppliers/apply?resume=${token}`);
  }

  const values = formToObject(form, ["regions", "categories", "trades", "capabilities", "ssipSchemes", "iso", "other"]);
  const errors: FieldErrors = {};
  let docs = draft.documents;
  let next: SupplierDraftData = draft;

  if (step === 1) {
    const p = step1.safeParse(values);
    if (!p.success) return { status: "error", errors: zodErrors(p.error), values };
    next = { ...draft, company: { ...p.data, phone: p.data.phone ?? "", companiesHouseStatus: draft.company?.companiesHouseStatus } };
  } else if (step === 2) {
    const p = step2.safeParse(values);
    if (!p.success) return { status: "error", errors: zodErrors(p.error), values };
    next = { ...draft, work: p.data };
  } else if (step === 3) {
    const ssipSchemes = (values.ssipSchemes as string[]).filter(Boolean);
    const cl = String(values.constructionline || "none");
    const schema = z.object({
      ssipExpiry: ssipSchemes.length ? futureDate("SSIP certificate") : z.string().optional(),
      constructionline: z.enum(["none", "bronze", "silver", "gold", "platinum"], { error: "Choose your Constructionline level" }),
      constructionlineExpiry: cl !== "none" ? futureDate("Constructionline") : z.string().optional(),
      iso: z.array(z.string()),
      other: z.array(z.string()),
      cscs: z.string().trim().max(300).optional().transform((v) => v || undefined),
    });
    const p = schema.safeParse(values);
    if (!p.success) Object.assign(errors, zodErrors(p.error));
    const d = p.success ? p.data : undefined;
    const constructionlineNumber = String(values.constructionlineNumber ?? "").trim().slice(0, 50) || undefined;
    if (cl !== "none" && !constructionlineNumber) errors.constructionlineNumber = "Enter your Constructionline membership number";
    const t = await readTickets(form, values, draft.accreditations?.tickets, docs, errors);
    docs = t.docs;
    if (ssipSchemes.length) {
      const doc = await handleUpload(form, "ssipCert", "ssip-cert", d?.ssipExpiry, errors);
      if (doc) docs = putDoc(docs, doc);
      else if (!has(docs, "ssip-cert") && !errors.ssipCert) errors.ssipCert = "Upload your SSIP certificate";
      else if (!doc && d?.ssipExpiry) docs = docs.map((x) => (x.type === "ssip-cert" ? { ...x, expiry: d.ssipExpiry } : x));
    } else docs = docs.filter((x) => x.type !== "ssip-cert");
    if (cl !== "none") {
      const doc = await handleUpload(form, "constructionlineCert", "constructionline-cert", d?.constructionlineExpiry, errors);
      if (doc) docs = putDoc(docs, doc);
      else if (!has(docs, "constructionline-cert") && !errors.constructionlineCert) errors.constructionlineCert = "Upload your Constructionline certificate";
      else if (!doc && d?.constructionlineExpiry) docs = docs.map((x) => (x.type === "constructionline-cert" ? { ...x, expiry: d.constructionlineExpiry } : x));
    } else docs = docs.filter((x) => x.type !== "constructionline-cert");
    if (Object.keys(errors).length || !d) {
      await removeUnreferenced(draft.documents, docs);
      return { status: "error", errors, values };
    }
    const ticketAnswers = await refreshWasteCheck(t.answers);
    next = {
      ...draft,
      documents: docs,
      accreditations: {
        constructionlineNumber: cl !== "none" ? constructionlineNumber : undefined,
        tickets: ticketAnswers,
        ssipSchemes,
        ssipExpiry: ssipSchemes.length ? d.ssipExpiry : undefined,
        constructionline: d.constructionline,
        constructionlineExpiry: cl !== "none" ? d.constructionlineExpiry : undefined,
        iso: d.iso,
        other: d.other,
        cscs: d.cscs,
      },
    };
  } else if (step === 4) {
    const designer = !!draft.work && (draft.work.capabilities.includes("design") || draft.work.categories.includes("consultants"));
    const insurance: SupplierDraftData["insurance"] = {};
    const covers = [
      { key: "el", label: "employer's liability", required: true },
      { key: "pl", label: "public liability", required: true },
      { key: "pi", label: "professional indemnity", required: designer },
      { key: "cw", label: "contract works", required: false },
    ] as const;
    for (const c of covers) {
      const limitRaw = String(values[`${c.key}Limit`] ?? "");
      const expiryRaw = String(values[`${c.key}Expiry`] ?? "");
      const given = limitRaw.trim() || expiryRaw.trim() || hasUpload(form, `${c.key}Cert`);
      if (!c.required && !given) {
        docs = docs.filter((x) => x.type !== c.key);
        continue;
      }
      const lp = money(c.label).safeParse(limitRaw);
      if (!lp.success) errors[`${c.key}Limit`] = lp.error.issues[0].message;
      const ep = futureDate(c.label).safeParse(expiryRaw);
      if (!ep.success) errors[`${c.key}Expiry`] = expiryRaw ? ep.error.issues[0].message : `Enter the ${c.label} expiry date`;
      const doc = await handleUpload(form, `${c.key}Cert`, c.key, ep.success ? ep.data : undefined, errors);
      if (doc) docs = putDoc(docs, doc);
      else if (!has(docs, c.key) && !errors[`${c.key}Cert`]) errors[`${c.key}Cert`] = `Upload your ${c.label} certificate`;
      else if (!doc && ep.success) docs = docs.map((x) => (x.type === c.key ? { ...x, expiry: ep.data } : x));
      insurance[c.key] = { limit: lp.success ? lp.data : undefined, expiry: ep.success ? ep.data : undefined };
    }
    if (Object.keys(errors).length) {
      await removeUnreferenced(draft.documents, docs);
      return { status: "error", errors, values };
    }
    next = { ...draft, documents: docs, insurance };
  } else if (step === 5) {
    const skip = skipsHealthAndSafety(draft.accreditations ?? {});
    const schema = z.object({
      modernSlavery: z.literal("yes", { error: "Confirm the modern slavery declaration" }),
      antiBribery: z.literal("yes", { error: "Confirm the anti-bribery declaration" }),
      supplierCode: z.literal("yes", { error: "Accept the supplier code to continue" }),
      platformRule: z.literal("yes", { error: "Accept the platform rule to continue" }),
      cis: z.enum(["gross", "net", "not-registered", "not-applicable"], { error: "Choose your CIS status" }),
    });
    const p = schema.safeParse(values);
    if (!p.success) Object.assign(errors, zodErrors(p.error));
    for (const t of ["hs-policy", "quality-policy", "env-policy", "equality-policy"]) {
      const field = t.replace(/-(\w)/g, (_m, c: string) => c.toUpperCase());
      const doc = await handleUpload(form, field, t, undefined, errors);
      if (doc) docs = putDoc(docs, doc);
    }
    if (!skip.skip && !has(docs, "hs-policy") && !errors.hsPolicy) {
      errors.hsPolicy = "Upload your health and safety policy, or go back and add a valid SSIP certificate or Constructionline Gold";
    }
    if (Object.keys(errors).length || !p.success) {
      await removeUnreferenced(draft.documents, docs);
      return { status: "error", errors, values };
    }
    next = {
      ...draft,
      documents: docs,
      policies: {
        hsMethod: skip.skip ? "accreditation" : "upload",
        modernSlavery: true,
        antiBribery: true,
        supplierCode: true,
        platformRule: true,
        cis: p.data.cis,
      },
    };
  } else {
    return { status: "error", message: "Unknown step." };
  }

  await store().update("supplier_draft", rec.id, { ...next, step: Math.min(6, step + 1) });
  await removeUnreferenced(next.documents, draft.documents);
  redirect(`/suppliers/apply?resume=${token}`);
}

/* ---------------- Step 6: submit ---------------- */

const submitSchema = z.object({
  consent,
  truthful: z.literal("yes", { error: "Confirm that the information you have given is true" }),
});

export async function submitApplication(_prev: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("resume") ?? "");
  const rec = await loadDraft(token);
  if (!rec) return { status: "error", message: "This application link has expired or is not valid. Please start again." };
  if (await isSpam(form, await clientIp())) return { status: "success", message: "Thank you." };
  const values = formToObject(form);
  const p = submitSchema.safeParse(values);
  if (!p.success) return { status: "error", errors: zodErrors(p.error), values };
  const d = rec.data;
  if (!d.company || !d.work || !d.accreditations || !d.insurance || !d.policies) {
    return { status: "error", message: "Some steps are not complete. Use Back to finish them." };
  }

  // One supplier record per email address (sign-in links go to the address).
  if (await findSupplierByEmail(d.email)) {
    return { status: "error", message: "This email address is already registered with us. Sign in to your supplier account to update your details, or start again with a different address." };
  }

  let ref: string;
  try {
    const registered = isRegisteredBusiness(d.company.businessType);
    const ch = registered ? await lookupCompany(d.company.companyNumber) : null;
    const chStatus = !registered ? "not-applicable" : ch === null ? null : ch === "not-found" ? "not found" : ch.status;
    const now = new Date();
    const accreditations = { ...d.accreditations, tickets: await refreshWasteCheck(d.accreditations.tickets) };
    const base = {
      email: d.email,
      company: { ...d.company, companiesHouseStatus: chStatus ?? undefined },
      work: d.work,
      accreditations,
      insurance: d.insurance,
      policies: d.policies,
      documents: d.documents,
    };
    const record: SupplierRecord = {
      ...base,
      status: "applied",
      suspended: suspendingExpired(d.documents, now).length > 0,
      checks: automaticChecks(base, chStatus, now),
      orderGates: computeOrderGates(base, now),
      orderGatesAt: now.toISOString(),
      prequalificationTask: "open",
      remindersSent: [],
      submittedAt: now.toISOString(),
      declaration: { truthful: true, consent: true, at: now.toISOString() },
    };
    ref = await nextReference("SUP");
    // Active supplier record: no expiry (kept while active, then 6 years; see header).
    const saved = await store().insert("supplier", record, { ref, expiresAt: null });
    await store().remove("supplier_draft", rec.id);
    await logEvent("form_submitted", { form: "FM-03", ref });

    const failed = record.checks.filter((c) => c.result !== "pass");
    const gates = gateSummary(record.orderGates ?? []);
    await Promise.all([
      emit("supplier.application_received", {
        to: { email: d.email, phone: d.company.phone, supplierId: saved.id },
        data: { name: d.company.contactName, ref, status: statusLabels.applied, accountUrl: `${siteUrl()}/suppliers/account` },
        toVisitor: true,
      }),
      emit("supplier.application_alert", {
        to: { email: inbox.supplyChain() },
        replyTo: d.email,
        data: {
          subject: `[${ref}] New supplier application: ${d.company.legalName}`,
          body: [
            `Reference: ${ref}`,
            `Business: ${d.company.legalName} (${d.company.companyNumber || businessTypeLabel(d.company.businessType)})`,
            `Companies House: ${chStatus ?? "not checked"}`,
            `Categories: ${d.work.categories.join(", ")}`,
            `Regions: ${d.company.regions.join(", ")}`,
            "",
            "Automatic checks:",
            ...record.checks.map((c) => `- ${c.check}: ${c.result.toUpperCase()} (${c.detail})`),
            "",
            ...(record.orderGates?.length
              ? ["Ticket order gates:", ...gates.eligible.map((g) => `- ${g}: eligible`), ...gates.blocked.map((g) => `- BLOCKED ${g}`), ""]
              : []),
            failed.length ? `${failed.length} check(s) need attention.` : "All automatic checks passed.",
            "Prequalification task: open. Target decision: 10 working days.",
          ].join("\n"),
        },
      }),
    ]);
  } catch (err) {
    await logEvent("form_failed", { form: "FM-03", context: "FM-03 submit", error: err instanceof Error ? err.name : "unknown" }, { alertOnRepeat: true });
    return { status: "error", values, message: "Sorry, we could not submit your application. Your answers are saved; please try again." };
  }
  redirect(`/suppliers/apply/submitted?ref=${encodeURIComponent(ref)}`);
}

/* ---------------- SC-03: one-time link sign-in ---------------- */

const SENT_MESSAGE = "If that email address is registered with us, we have sent a sign-in link to it. The link works once and expires in 15 minutes.";

async function findSupplierByEmail(addr: string) {
  const all = await store().list<SupplierRecord>("supplier");
  return all.find((r) => r.data.email.toLowerCase() === addr.toLowerCase()) ?? null;
}

export async function requestLogin(_prev: FormState, form: FormData): Promise<FormState> {
  const values = formToObject(form);
  if (await isSpam(form, await clientIp())) return { status: "success", message: SENT_MESSAGE };
  const p = z.object({ email }).safeParse(values);
  if (!p.success) return { status: "error", errors: zodErrors(p.error), values };
  const addr = p.data.email.toLowerCase();
  const ip = await clientIp();
  // After the response, so a registered address takes no longer to answer than an unknown one.
  after(async () => {
    try {
      const supplier = await findSupplierByEmail(addr);
      if (supplier && !(await overLimit("signin-pair", `${addr}|${ip ?? ""}`)) && !(await overLimit("signin-to", addr))) {
        const { token, hash } = newToken();
        await store().insert("login_token", { supplierId: supplier.id, used: false }, { ref: hash, expiresAt: new Date(Date.now() + LOGIN_MINUTES * 60_000) });
        await emit("supplier.signin_link", {
          to: { email: supplier.data.email },
          data: { minutes: String(LOGIN_MINUTES), signinUrl: `${siteUrl()}/suppliers/account/verify?token=${token}` },
        });
      }
      await logEvent("supplier_login_requested", { matched: !!supplier });
    } catch (err) {
      await logEvent("form_failed", { form: "SC-03", context: "SC-03 login", error: err instanceof Error ? err.name : "unknown" }, { alertOnRepeat: true });
    }
  });
  return { status: "success", message: SENT_MESSAGE };
}

/** Consumes the one-time token by POST (so email link scanners cannot use it up). */
export async function consumeLogin(_prev: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  // Find and delete in one step: two simultaneous clicks cannot both sign in.
  const rec = token ? await store().consumeByRef<{ supplierId: string; used: boolean }>("login_token", hashToken(token)) : null;
  if (!rec || rec.data.used || !rec.expiresAt || new Date(rec.expiresAt) < new Date()) {
    return { status: "error", message: "This sign-in link has expired or has already been used. Ask for a new link below." };
  }
  const supplier = await store().get<SupplierRecord>("supplier", rec.data.supplierId);
  if (!supplier) return { status: "error", message: "This sign-in link has expired or has already been used. Ask for a new link below." };
  await setSupplierSession(supplier.id, supplier.data.sessionVersion ?? 0);
  await logEvent("supplier_signed_in", { ok: true });
  redirect("/suppliers/account");
}

/**
 * Message preferences in the supplier account: text and WhatsApp can be switched
 * off. Email, the in-app feed and mandatory notices (suspension, blocked orders,
 * sign-in links) always go out.
 */
export async function updateMessagePrefs(form: FormData): Promise<void> {
  const rec = await getSignedInSupplier();
  if (!rec) redirect("/suppliers/account");
  const off = (["sms", "whatsapp"] as const).filter((c) => form.get(c) !== "on");
  await setChannelsOff(rec.data.email, [...off]);
  await logEvent("supplier_message_prefs", { sms: !off.includes("sms"), whatsapp: !off.includes("whatsapp") });
  redirect("/suppliers/account?prefs=saved#messages");
}

/** Signs out everywhere: bumping the session version invalidates every earlier session cookie. */
export async function signOut() {
  const rec = await getSignedInSupplier();
  if (rec) await store().update("supplier", rec.id, { ...rec.data, sessionVersion: (rec.data.sessionVersion ?? 0) + 1 });
  await clearSupplierSession();
  redirect("/suppliers/account");
}

/* ---------------- SC-03: replace a document ---------------- */

export async function uploadRenewal(_prev: FormState, form: FormData): Promise<FormState> {
  const rec = await getSignedInSupplier();
  if (!rec) return { status: "error", message: "Your session has ended. Please sign in again." };
  const values = formToObject(form);
  const types = Object.keys(docTypeLabels);
  const insuranceTypes = ["el", "pl", "pi", "cw"];
  const type = String(values.docType ?? "");
  const errors: FieldErrors = {};
  if (!types.includes(type)) errors.docType = "Choose which document you are uploading";
  const ticket = ticketForDocType(type);
  const tf = ticket && ticket.id !== "constructionline" ? ticket.id : undefined;
  const prevTicket = tf ? rec.data.accreditations.tickets?.[tf] : undefined;
  let number = String(values.number ?? "").trim() || (ticket?.id === "constructionline" ? rec.data.accreditations.constructionlineNumber : prevTicket?.number) || "";
  let needsExpiry = !type.endsWith("-policy");
  if (ticket) {
    if (!number) errors.number = `Enter the ${ticket.numberLabel.toLowerCase()}`;
    else if (number.length > 500) errors.number = "The number must be 500 characters or fewer";
    else if (ticket.id === "waste-carrier") {
      const n = normaliseWasteCarrierNumber(number);
      if (!n) errors.number = "Enter a waste carrier number that starts CBDU or CBDL followed by digits, like CBDU123456";
      else {
        number = n.number;
        if (n.tier === "lower" && !String(values.expiry ?? "").trim()) needsExpiry = false;
      }
    }
  }
  let expiry: string | undefined;
  if (needsExpiry) {
    const e = futureDate("new").safeParse(String(values.expiry ?? ""));
    if (!e.success) errors.expiry = values.expiry ? e.error.issues[0].message : "Enter the new expiry date";
    else expiry = e.data;
  }
  let limit: number | undefined;
  if (insuranceTypes.includes(type) && String(values.limit ?? "").trim()) {
    const l = money("insurance").safeParse(String(values.limit));
    if (!l.success) errors.limit = l.error.issues[0].message;
    else limit = l.data;
  }
  if (Object.keys(errors).length) return { status: "error", errors, values };
  const doc = await handleUpload(form, "file", type, expiry, errors);
  if (!doc) return { status: "error", errors: { file: errors.file ?? "Choose the file to upload", ...errors }, values };

  const data = rec.data;
  const documents = [...data.documents.map((d) => (d.type === type && !d.superseded ? { ...d, superseded: true } : d)), doc];
  const insurance = { ...data.insurance };
  if (insuranceTypes.includes(type)) {
    const k = type as "el" | "pl" | "pi" | "cw";
    insurance[k] = { limit: limit ?? insurance[k]?.limit, expiry };
  }
  const accreditations = { ...data.accreditations };
  if (type === "ssip-cert") accreditations.ssipExpiry = expiry;
  if (type === "constructionline-cert") {
    accreditations.constructionlineExpiry = expiry;
    if (number) accreditations.constructionlineNumber = number;
  }
  if (tf) {
    const sameNumber = prevTicket?.number === number;
    // A renewed upload re-checks the waste carrier register (the registration may have been renewed).
    accreditations.tickets = await refreshWasteCheck({ ...accreditations.tickets, [tf]: { number, expiry, register: sameNumber && tf !== "waste-carrier" ? prevTicket?.register : undefined } });
  }
  const suspended = suspendingExpired(documents).length > 0;
  const now = new Date();
  const orderGates = computeOrderGates({ ...data, documents, accreditations }, now);
  const unblocked = (data.orderGates ?? []).filter((g) => !g.eligible && orderGates.some((n) => n.work === g.work && n.eligible)).map((g) => g.label);
  await store().update<SupplierRecord>("supplier", rec.id, { ...data, documents, insurance, accreditations, suspended, orderGates, orderGatesAt: now.toISOString() });
  await logEvent("supplier_document_renewed", { ref: rec.ref ?? "", type });
  await emit("supplier.document_renewed_alert", {
    to: { email: inbox.supplyChain() },
    data: {
      subject: `[${rec.ref}] Document renewed: ${docTypeLabels[type]}`,
      body: `${data.company.legalName} uploaded a renewed ${docTypeLabels[type]}${expiry ? `, expiring ${expiry}` : ""}${limit ? `, limit £${limit.toLocaleString("en-GB")}` : ""}.\nFile scan status: ${doc.file.scan}.${data.suspended && !suspended ? "\nNo documents are now expired: the supplier is no longer suspended from new awards." : ""}${unblocked.length ? `\nNow eligible for orders: ${unblocked.join(", ")}.` : ""}${tf === "waste-carrier" ? `\nWaste carrier register: ${accreditations.tickets?.["waste-carrier"]?.register?.detail ?? "not checked"}.` : ""}`,
    },
  });
  const stillBlocked = orderGates.filter((g) => !g.eligible && g.blockedBy.some((b) => b.docType === type));
  return {
    status: "success",
    message: `Thank you. Your ${ticket ? docTypeLabels[type] : docTypeLabels[type].toLowerCase()} ${ticket?.id === "nsi30" || type === "shea-power-cards" ? "have" : "has"} been updated.${unblocked.length ? ` You can now receive orders for: ${unblocked.join(", ")}.` : ""}${stillBlocked.length ? ` Still blocked: ${stillBlocked.map((g) => `${g.label} (${g.blockedBy.map((b) => b.detail).join("; ")})`).join(", ")}.` : ""}`,
  };
}
