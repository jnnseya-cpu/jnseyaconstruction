import "server-only";
import { getLegalEntity, siteUrl } from "@/shared/cms";
import { group } from "@/shared/content/settings";
import type { BrandCompany } from "@/shared/events/catalogue";

/**
 * Branded email: the company's logo, brand colour and legal details on every
 * outbound email (brand tokens from section 3; text colours are the
 * accessible-on-white variants). Table layout and inline styles, so Outlook
 * and Gmail render it the same.
 */

interface Brand {
  name: string;
  accent: string;
  accentText: string;
  logo: string;
  logoWidth: number;
  logoHeight: number;
}

export const BRANDS: Record<BrandCompany, Brand> = {
  group: { name: "Nseya Group Construction", accent: "#1BA996", accentText: "#138172", logo: "/brand/nseya-group-logo.png", logoWidth: 170, logoHeight: 63 },
  consultancy: { name: "Nseya Consultancy", accent: "#1BA996", accentText: "#138172", logo: "/brand/nseya-group-logo.png", logoWidth: 170, logoHeight: 63 },
  construction: { name: "Nseya Construction", accent: "#1E5AA8", accentText: "#1E5AA8", logo: "/brand/nseya-group-logo.png", logoWidth: 170, logoHeight: 63 },
  etablix: { name: "ETABLIX", accent: "#F2A20C", accentText: "#9A6200", logo: "/brand/etablix-logo.png", logoWidth: 180, logoHeight: 40 },
};

export const isBrandCompany = (c: unknown): c is BrandCompany => typeof c === "string" && c in BRANDS;

/** Legal-entity lines, read from src/shared/content/settings.ts (never hard-coded). */
export function legalLines(company: BrandCompany = "group"): string[] {
  const e = getLegalEntity(company);
  return [
    `${e.legalName}, company number ${e.companyNumber}${e.tradingAs ? ` (trading as ${e.tradingAs})` : ""}. ${e.placeOfRegistration}.`,
    `Registered office: ${e.registeredOffice}.${e.icoRegistration ? ` ICO registration ${e.icoRegistration}.` : ""}`,
  ];
}

/** Plain-text signature for the text part of every outbound email. */
export function textSignature(company: BrandCompany = "group"): string {
  const lines = [BRANDS[company].name, ...legalLines(company)];
  if (company === "etablix") lines.push(`Visit etablix.com: ${group.etablixUrl}`);
  return `\n\n${lines.join("\n")}`;
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Escapes text, turns URLs into links and blank lines into paragraphs. */
export function textToHtml(text: string, linkColour: string): string {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((para) => {
      const html = escapeHtml(para)
        .replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)'"]/g, (url) => `<a href="${url}" style="color:${linkColour};word-break:break-all;">${url}</a>`)
        .replace(/\n/g, "<br>");
      return `<p style="margin:0 0 16px 0;">${html}</p>`;
    })
    .join("");
}

/** The branded HTML email. `text` is the message body without signature. */
export function renderEmailHtml(opts: { company: BrandCompany; subject: string; text: string; internal?: boolean }): string {
  const b = BRANDS[opts.company];
  const base = siteUrl();
  const legal = legalLines(opts.company).map(escapeHtml).join("<br>");
  const etablix = opts.company === "etablix" ? `<br><a href="${group.etablixUrl}" style="color:${b.accentText};">Visit etablix.com</a>` : "";
  const internalNote = opts.internal ? `<p style="margin:0 0 8px 0;font-size:12px;color:#5B6770;">Internal notification from the website. Not sent to the customer.</p>` : "";
  return `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(opts.subject)}</title></head>
<body style="margin:0;padding:0;background:#E6E8EA;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#E6E8EA;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#FFFFFF;border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;color:#0E2A3B;">
<tr><td style="height:6px;background:${b.accent};font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:24px 32px 8px 32px;"><a href="${base}" style="text-decoration:none;"><img src="${base}${b.logo}" width="${b.logoWidth}" height="${b.logoHeight}" alt="${escapeHtml(b.name)}" style="display:block;border:0;width:${b.logoWidth}px;height:${b.logoHeight}px;"></a></td></tr>
<tr><td style="padding:16px 32px 8px 32px;font-size:15px;line-height:23px;">${internalNote}${textToHtml(opts.text, b.accentText)}</td></tr>
<tr><td style="padding:0 32px 24px 32px;font-size:15px;line-height:23px;"><strong>${escapeHtml(b.name)}</strong><br><a href="${base}" style="color:${b.accentText};">www.nseyagroup.com</a></td></tr>
<tr><td style="padding:16px 32px 24px 32px;border-top:1px solid #E6E8EA;font-size:11px;line-height:16px;color:#5B6770;">${legal}${etablix}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}
