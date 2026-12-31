import type { LegalEntity } from "./types";

/**
 * Company settings (CMS "company settings" type). The legal-entity footer is
 * read from here on every page: change it in one place (spec section 3).
 */
export const groupLegalEntity: LegalEntity = {
  legalName: "JNN GLOBAL LTD",
  companyNumber: "15405437",
  tradingAs: "Etablix and JNseya Construction and Consultants",
  placeOfRegistration: "Registered in England and Wales",
  registeredOffice: "30 Fairford Road, Kingstanding, Birmingham B44 8DJ",
  icoRegistration: "C2089949",
};

export const office = {
  streetAddress: "30 Fairford Road, Kingstanding",
  locality: "Birmingham",
  postalCode: "B44 8DJ",
  country: "GB",
  mapUrl: "https://www.openstreetmap.org/search?query=30%20Fairford%20Road%2C%20Birmingham%20B44%208DJ",
};

/**
 * Public contact details, from the Phase 1 copy deck. Before launch (WEB-13):
 * the phone line and the contact@ mailbox must be live (empty values are not rendered).
 */
/**
 * Domains (spec section 3 and decision D1). The live address is
 * www.nseyagroup.com; the bare nseyagroup.com and the other three domains
 * redirect permanently to it (src/middleware.ts).
 */
export const domains = {
  canonical: "www.nseyagroup.com",
  redirects: ["nseyagroup.com", "nseyagroup.co.uk", "www.nseyagroup.co.uk", "nseya.uk", "www.nseya.uk"],
};

/** Group mailboxes on the group domain (D1). Inbox routing in .env can override each. */
export const mailboxes = {
  /** Main public contact address. */
  contact: "contact@nseyagroup.com",
  careers: "careers@nseyagroup.com",
  suppliers: "suppliers@nseyagroup.com",
  justin: "justin.n@nseyagroup.com",
};

export const contact = {
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? mailboxes.contact,
  /** Copy deck: "Or call Justin directly on +44 7493 216101." */
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "+44 7493 216101",
  responseTime: "We reply within one working day.",
};

export const leadership = {
  name: "Justin Nseya",
  postNominals: "MCIOB",
  role: "Group Chief Executive",
  /**
   * Factual CV only (PG-02), from the Phase 1 copy deck. Project experience
   * here is Justin's own, never the companies'.
   */
  cv: [
    "Chartered construction manager with 14+ years on major infrastructure: data centres, energy and grid, offshore wind, rail and metro.",
    "MSc BIM Management. BSc Construction Management. CSCS Professionally Qualified Person.",
  ] as string[],
  /**
   * Justin's own training, shown only with a certificate seen and an expiry
   * date (honesty rules). Certificates checked 31 Dec 2026: CITB Site Safety
   * Plus, all completed 30 Dec 2026. The CITB ID and the certificate files are
   * personal data and are not published. Expired lines hide automatically.
   * The DRHS line is the eLearning that comes before the classroom course:
   * change it to the full course once that certificate is in.
   */
  training: [
    { name: "Fire safety in buildings", issuer: "CITB Site Safety Plus", completed: "2026-12-30", expires: "2031-12-31" },
    { name: "Fire safety awareness in construction and the built environment", issuer: "CITB Site Safety Plus", completed: "2026-12-30", expires: "2031-12-31" },
    { name: "Temporary works general awareness", issuer: "CITB Site Safety Plus", completed: "2026-12-30", expires: "2031-12-31" },
    { name: "Director's Role for Health and Safety, eLearning (before the classroom course)", issuer: "CITB Site Safety Plus", completed: "2026-12-30", expires: "2027-12-30" },
  ] as { name: string; issuer: string; completed: string; expires: string }[],
  /**
   * Justin's personal authorisation and card, not the company's. Expiry month
   * from Justin, 31 Dec 2026 (both December 2029); shown to the end of that
   * month, then hidden automatically, with every line that depends on them.
   */
  authorisations: [
    { id: "ng-competent-person", name: "National Grid Competent Person", expires: "2029-12-31", validTo: "December 2029" },
    { id: "shea-power", name: "EUSR SHEA Power passport", expires: "2029-12-31", validTo: "December 2029" },
  ],
};

/** True while Justin's named authorisation or card is in date (UK date). */
export function founderHolds(id: "ng-competent-person" | "shea-power", now: Date = new Date()) {
  const a = leadership.authorisations.find((x) => x.id === id);
  return !!a && now.toISOString().slice(0, 10) <= a.expires;
}

export const group = {
  name: "Nseya Group Construction",
  /** Group line (copy deck): hero headline and footer line. */
  promise: "Certainty, engineered.",
  tradingStart: "2027",
  etablixUrl: "https://etablix.com",
  legacyResidentialUrl: "https://www.jnseya.co.uk",
  /**
   * Public profiles the group controls, listed in search data (sameAs) and the
   * footer. TO CONFIRM (Justin): add the LinkedIn company page and Google
   * Business Profile links once they are live.
   */
  profiles: [] as string[],
};
