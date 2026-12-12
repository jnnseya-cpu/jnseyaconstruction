/**
 * Content filter for form spam that gets past the honeypot and Turnstile:
 * mostly SEO and "submit your site to Google" pitches, often sent from a
 * look-alike of our own domain (e.g. domains@search-nseyagroup.com).
 *
 * Rules are deliberately narrow: a construction client never writes about
 * search indexes or backlinks, so a match is safe to drop. Returns the rule
 * that matched (logged without personal data) or null.
 */

/** Domains that are really ours, and the group's other sites. */
const OWN_DOMAINS = new Set(["nseyagroup.com", "nseyagroup.co.uk", "nseya.uk", "etablix.com", "jnseya.co.uk"]);

const SEO_PITCH =
  /search index|google'?s index|index(?:ed|ing)? (?:your|the) (?:site|website|domain)|seo (?:service|package|expert|agency|ranking|audit|optimi[sz]ation)|backlinks?|first page of google|rank(?:ing)? (?:higher|on google|#?1 on)|submit (?:your |the )?(?:site|website|domain|url)|search engine (?:submission|registration)|domain (?:listing|registration notice|renewal notice)|guest post/i;

/** Link to a throwaway top-level domain typical of spam landing pages. */
/** Label length bounded (DNS max 63) so the pattern stays linear on long input without dots. */
const SPAM_TLD_LINK = /\b[a-z0-9-]{1,63}\.(?:live|xyz|top|click|icu|buzz|cfd|sbs|rest|bond)\b/i;
const URL = /https?:\/\/|\bwww\./gi;

const IGNORED = new Set(["website_url", "cf-turnstile-response"]);

export type SpamRule = "lookalike-domain" | "seo-pitch" | "spam-link" | "too-many-links" | "oversized";

/** No real field is longer than this (the longest form field allows 5,000 characters). Checked before any pattern runs. */
export const MAX_FIELD_CHARS = 20_000;
export const MAX_FORM_CHARS = 60_000;

export function spamContentReason(form: FormData): SpamRule | null {
  const text: string[] = [];
  let total = 0;
  for (const [key, value] of form.entries()) {
    if (typeof value !== "string") continue;
    total += key.length + value.length;
    if (value.length > MAX_FIELD_CHARS || total > MAX_FORM_CHARS) return "oversized";
    if (IGNORED.has(key) || key.startsWith("$")) continue;
    if (/e-?mail/i.test(key)) {
      const domain = value.trim().toLowerCase().split("@")[1] ?? "";
      if (domain && /nseya|etablix/.test(domain) && !OWN_DOMAINS.has(domain)) return "lookalike-domain";
      continue;
    }
    text.push(value);
  }
  const all = text.join("\n");
  if (SEO_PITCH.test(all)) return "seo-pitch";
  if (SPAM_TLD_LINK.test(all)) return "spam-link";
  if ((all.match(URL) ?? []).length >= 3) return "too-many-links";
  return null;
}
