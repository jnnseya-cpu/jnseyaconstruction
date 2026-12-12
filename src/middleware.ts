import { NextResponse, type NextRequest } from "next/server";
import { domains } from "@/shared/content/settings";
import { canonicalUrl } from "@/shared/redirects";

/**
 * 301 redirects from nseyagroup.com and the group's other domains
 * (nseyagroup.co.uk, nseya.uk; nseyagroupe.com dropped in the spec of 12 Dec 2026) to https://www.nseyagroup.com, keeping the
 * path and query (decision D1). These can also be set at the load balancer;
 * this keeps them working if DNS points the extra domains at the app.
 */
export function middleware(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (domains.redirects.includes(host)) {
    return NextResponse.redirect(canonicalUrl(req.nextUrl.pathname, req.nextUrl.search), 301);
  }
  return NextResponse.next();
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
