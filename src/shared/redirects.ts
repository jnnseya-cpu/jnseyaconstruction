import { domains } from "./content/settings";

/**
 * Always the canonical host. The path is set through the pathname setter, never
 * parsed as a URL, so "//evil.com" or "/\\evil.com" cannot turn into another
 * host (open redirect).
 */
export function canonicalUrl(pathname: string, search: string) {
  const url = new URL(`https://${domains.canonical}`);
  url.pathname = pathname.replace(/^[/\\]+/, "/");
  url.search = search;
  return url;
}
