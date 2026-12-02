"use server";

import { z } from "zod";
import { emit } from "@/backend/events/engine";
import { inbox, plainLabel } from "@/backend/forms/email";
import { logEvent } from "@/backend/forms/log";
import { clientIp } from "@/backend/forms/ratelimit";
import { isSpam } from "@/backend/forms/spam";
import { addYears, nextReference, store } from "@/backend/forms/store";
import type { BrandCompany } from "@/shared/events/catalogue";
import type { FormState } from "@/shared/forms/types";
import { uploadErrorField } from "@/shared/forms/upload-rules";
import { takeUpload, type StoredFile } from "@/backend/forms/uploads";
import { budgetBands, companyOptions, enquiryTypeLabels, enquiryTypes } from "@/shared/forms/enquiry-options";
import { consent, email, formToObject, oneOf, opt, phone, req, zodErrors } from "@/shared/forms/validate";

/* FM-01 Project enquiry, FM-02 Site Systems Diagnostic, FM-05 General contact.
   Retention: enquiries 2 years (section 9). */

const enquirySchema = z.object({
  name: req("your name", 120),
  organisation: opt(160),
  email,
  company: oneOf(companyOptions, "Choose which company you want to talk to"),
  enquiryType: z.enum(enquiryTypes).optional().or(z.literal("")).transform((v) => v || "project"),
  message: req("a few words about your project", 5000),
  consent,
  phone: phone(false),
  location: opt(160),
  budget: z.enum(budgetBands).optional().or(z.literal("")).transform((v) => v || undefined),
  startDate: opt(40),
  sourcePage: opt(200),
});

/** Email branding for the company the visitor chose. */
const brandFor = (c: string): BrandCompany => (c === "consultancy" || c === "etablix" || c === "construction" ? c : "group");
const companyName = { consultancy: "Nseya Consultancy", etablix: "ETABLIX", construction: "Nseya Construction", "not-sure": "Nseya Group Construction" };
const companyInbox = (c: (typeof companyOptions)[number]) =>
  c === "consultancy" ? inbox.consultancy() : c === "etablix" ? inbox.etablix() : c === "construction" ? inbox.construction() : inbox.group();


export async function submitEnquiry(_prev: FormState, form: FormData): Promise<FormState> {
  const values = formToObject(form);
  if (await isSpam(form, await clientIp())) {
    await logEvent("spam_blocked", { form: "FM-01" });
    // Same response as success without a reference, so bots learn nothing.
    return { status: "success", message: "Thank you. Your message has been received." };
  }
  const parsed = enquirySchema.safeParse(values);
  const errors = parsed.success ? {} : zodErrors(parsed.error);

  let attachment: StoredFile | undefined;
  // Claim the upload only when the rest of the form is valid, so a failed
  // submission never leaves an orphaned file (unclaimed uploads expire in a day).
  const uploadError = form.get(uploadErrorField("attachment"));
  if (typeof uploadError === "string" && uploadError) errors.attachment = uploadError.slice(0, 200);
  if (parsed.success && !Object.keys(errors).length) {
    const saved = await takeUpload(form, "attachment", "attachment");
    if (saved && "error" in saved) errors.attachment = saved.error;
    else attachment = saved;
  }
  if (!parsed.success || Object.keys(errors).length) {
    return { status: "error", errors, values };
  }

  const d = parsed.data;
  try {
    const ref = await nextReference("NSY");
    await store().insert(
      "enquiry",
      { form: "FM-01", ...d, attachment, status: "new", crm: "pending" },
      { ref, expiresAt: addYears(new Date(), 2) },
    );
    await logEvent("form_submitted", { form: "FM-01", ref, company: d.company });

    await Promise.all([
      emit("enquiry.received", { to: { email: d.email }, data: { name: d.name, ref }, company: brandFor(d.company), toVisitor: true }),
      emit("enquiry.alert", {
        to: { email: companyInbox(d.company) },
        replyTo: d.email,
        company: brandFor(d.company),
        data: {
          subject: `[${ref}] ${enquiryTypeLabels[d.enquiryType]} – ${companyName[d.company]}`,
          body: [
              `Reference: ${ref}`,
              `Company wanted: ${companyName[d.company]}`,
              `Type: ${enquiryTypeLabels[d.enquiryType]}`,
              `Name: ${d.name}`,
              d.organisation && `Organisation: ${d.organisation}`,
              `Email: ${d.email}`,
              d.phone && `Phone: ${d.phone}`,
              d.location && `Location: ${d.location}`,
              d.budget && `Budget band: ${d.budget}`,
              d.startDate && `Start date: ${d.startDate}`,
              d.sourcePage && `Sent from page: ${d.sourcePage}`,
              attachment && `Attachment: ${attachment.name} (stored privately, id ${attachment.id}, scan ${attachment.scan})`,
              "",
              d.message,
            ]
              .filter(Boolean)
              .join("\n"),
        },
      }),
    ]);
    return { status: "success", ref };
  } catch (err) {
    await logEvent("form_failed", { form: "FM-01", context: "FM-01", error: err instanceof Error ? err.name : "unknown" }, { alertOnRepeat: true });
    return { status: "error", values, message: "Sorry, we could not send your enquiry. Please try again, or email us directly." };
  }
}

/* ---------- FM-05 General contact and press ---------- */

const contactSchema = z.object({ name: req("your name", 120), email, message: req("your message", 5000), consent });

export async function submitContact(_prev: FormState, form: FormData): Promise<FormState> {
  const values = formToObject(form);
  if (await isSpam(form, await clientIp())) return { status: "success", message: "Thank you. Your message has been received." };
  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: zodErrors(parsed.error), values };
  const d = parsed.data;
  try {
    const ref = await nextReference("GEN");
    await store().insert("contact", { form: "FM-05", ...d }, { ref, expiresAt: addYears(new Date(), 2) });
    await logEvent("form_submitted", { form: "FM-05", ref });
    await Promise.all([
      emit("contact.received", { to: { email: d.email }, data: { name: d.name, ref }, toVisitor: true }),
      emit("contact.alert", {
        to: { email: inbox.group() },
        replyTo: d.email,
        data: { subject: `[${ref}] General contact from ${plainLabel(d.name, "a visitor")}`, body: `Reference: ${ref}\nName: ${d.name}\nEmail: ${d.email}\n\n${d.message}` },
      }),
    ]);
    return { status: "success", ref };
  } catch (err) {
    await logEvent("form_failed", { form: "FM-05", context: "FM-05", error: err instanceof Error ? err.name : "unknown" }, { alertOnRepeat: true });
    return { status: "error", values, message: "Sorry, we could not send your message. Please try again." };
  }
}
