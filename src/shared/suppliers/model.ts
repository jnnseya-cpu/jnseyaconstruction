import type { StoredFile } from "@/shared/forms/upload-rules";
import type { InsuranceSet } from "./minimums";
import type { AccreditationAnswers } from "./rules";
import type { OrderGate, TicketAnswers } from "./tickets";

/** A document held on a supplier record. Bank details are never stored here. */
export interface SupplierDoc {
  id: string;
  type: string;
  label: string;
  expiry?: string;
  file: StoredFile;
  uploadedAt: string;
  superseded?: boolean;
}

export interface SupplierCompany {
  /** limited | llp | sole-trader | partnership. Older records without it are limited companies. */
  businessType?: string;
  legalName: string;
  /** Empty for sole traders and partnerships. */
  companyNumber: string;
  registeredAddress: string;
  vatNumber?: string;
  yearsTrading: string;
  size: string;
  contactName: string;
  contactRole?: string;
  phone: string;
  regions: string[];
  companiesHouseStatus?: string;
}

export interface SupplierWork {
  categories: string[];
  trades: string[];
  otherTrades?: string;
  jobSize: string;
  capacityPeople?: string;
  capacityPlant?: string;
  capabilities: string[];
}

export interface SupplierAccreditations extends AccreditationAnswers {
  iso: string[];
  other: string[];
  cscs?: string;
  constructionlineNumber?: string;
  /** Cyber Essentials, waste carrier, SHEA Power and NSI 30 (Constructionline uses the fields above). */
  tickets?: TicketAnswers;
}

export interface SupplierPolicies {
  hsMethod?: "upload" | "accreditation";
  modernSlavery: boolean;
  antiBribery: boolean;
  supplierCode: boolean;
  platformRule: boolean;
  cis: string;
}

export interface SupplierDraftData {
  email: string;
  step: number;
  company?: SupplierCompany;
  work?: SupplierWork;
  accreditations?: SupplierAccreditations;
  insurance?: InsuranceSet;
  policies?: SupplierPolicies;
  documents: SupplierDoc[];
}

export interface AutomaticCheck {
  check: string;
  result: "pass" | "fail" | "not-checked";
  detail: string;
}

export type SupplierStatus = "applied" | "approved" | "approved-conditions" | "more-info" | "not-approved";

export interface SupplierRecord {
  /** Bumped on sign-out: every session issued before it stops working (all devices). */
  sessionVersion?: number;
  email: string;
  company: SupplierCompany;
  work: SupplierWork;
  accreditations: SupplierAccreditations;
  insurance: InsuranceSet;
  policies: SupplierPolicies;
  documents: SupplierDoc[];
  status: SupplierStatus;
  /** Suspended from new awards while any required document has expired. */
  suspended: boolean;
  checks: AutomaticCheck[];
  /** Per ticket-gated work type: eligible for orders, or blocked and why. Refreshed by the daily job. */
  orderGates?: OrderGate[];
  orderGatesAt?: string;
  prequalificationTask: "open" | "done";
  remindersSent: string[];
  submittedAt: string;
  declaration: { truthful: true; consent: true; at: string };
}
