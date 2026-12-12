import { afterEach, describe, expect, it } from "vitest";
import { greeting } from "@/backend/forms/email";
import { limitKey, normaliseSubject } from "@/backend/forms/ratelimit";
import { spamContentReason } from "@/backend/forms/spam-content";
import { keepSessionVersion } from "@/backend/forms/store";
import { scan } from "@/backend/forms/uploads";
import { canonicalUrl } from "@/shared/redirects";
import { checkUpload, contentTypeFor } from "@/shared/forms/upload-rules";

/* Regression tests for the December 2026 security review. */

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("spam filter cannot be made slow", () => {
  it("rejects an oversized field before any pattern runs", () => {
    const t = Date.now();
    expect(spamContentReason(form({ message: "a-".repeat(500_000) }))).toBe("oversized");
    expect(Date.now() - t).toBeLessThan(200);
  });
  it("stays fast on long dot-free input under the size cap", () => {
    const t = Date.now();
    spamContentReason(form({ message: "a-".repeat(9_000) }));
    expect(Date.now() - t).toBeLessThan(200);
  });
  it("still catches spam links", () => {
    expect(spamContentReason(form({ message: "see promo-deal.xyz now" }))).toBe("spam-link");
  });
});

describe("greeting refuses domain names", () => {
  it("drops a name that is really a link", () => {
    expect(greeting("Claim refund at nseya-refunds.com today")).toBe("Hello,");
    expect(greeting("pay.here")).toBe("Hello,");
  });
  it("keeps initials", () => {
    expect(greeting("J. Smith")).toBe("Dear J. Smith,");
  });
});

describe("rate limits count people, not spellings", () => {
  it("ignores +tags and Gmail dots", () => {
    expect(normaliseSubject("email-to", "Vic.Tim+1@gmail.com")).toBe("victim@gmail.com");
    expect(normaliseSubject("email-to", "victim+x@googlemail.com")).toBe("victim@gmail.com");
    expect(normaliseSubject("email-to", "a.b+c@example.org")).toBe("a.b@example.org");
    expect(limitKey("email-to", "victim+1@example.org", 0)).toBe(limitKey("email-to", "victim+2@example.org", 0));
  });
  it("counts an IPv6 /64 as one visitor", () => {
    expect(normaliseSubject("form-ip", "2001:db8:1:2::5")).toBe(normaliseSubject("form-ip", "2001:db8:1:2:ffff:1:2:3"));
    expect(normaliseSubject("form-ip", "2001:db8:1:2::5")).not.toBe(normaliseSubject("form-ip", "2001:db8:1:3::5"));
    expect(normaliseSubject("form-ip", "::ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(normaliseSubject("form-ip", "203.0.113.7")).toBe("203.0.113.7");
  });
});

describe("upload types", () => {
  it("does not treat built-in object names as allowed types", () => {
    expect(contentTypeFor("attachment", "x.constructor")).toBeUndefined();
    expect(contentTypeFor("attachment", "x.__proto__")).toBeUndefined();
    expect(checkUpload("attachment", "x.constructor", 100)).toMatch(/must be/);
    expect(contentTypeFor("cv", "cv.pdf")).toBe("application/pdf");
  });
});

describe("virus scan fails closed", () => {
  const saved = process.env.CLAMAV_URL;
  afterEach(() => {
    process.env.CLAMAV_URL = saved;
  });
  const reply = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  it("is clean only on an explicit 'not infected'", async () => {
    process.env.CLAMAV_URL = "https://scanner.invalid/scan";
    expect(await scan(Buffer.from("x"), reply(200, { infected: false }))).toBe("clean");
    expect(await scan(Buffer.from("x"), reply(200, { data: { result: [{ is_infected: false }] } }))).toBe("clean");
    expect(await scan(Buffer.from("x"), reply(200, { infected: true }))).toBe("infected");
    expect(await scan(Buffer.from("x"), reply(200, { data: { result: [{ is_infected: true }] } }))).toBe("infected");
  });
  it("stays pending on errors and unknown answers", async () => {
    process.env.CLAMAV_URL = "https://scanner.invalid/scan";
    expect(await scan(Buffer.from("x"), reply(413, { error: "too large" }))).toBe("pending");
    expect(await scan(Buffer.from("x"), reply(200, { error: "x" }))).toBe("pending");
    expect(await scan(Buffer.from("x"), reply(200, { infected: "no" }))).toBe("pending");
    expect(await scan(Buffer.from("x"), (async () => { throw new Error("down"); }) as unknown as typeof fetch)).toBe("pending");
  });
});

describe("domain redirects", () => {
  it("never leave our host", () => {
    expect(canonicalUrl("//evil.com/a", "?b=1").href).toBe("https://www.nseyagroup.com/evil.com/a?b=1");
    expect(canonicalUrl("/\\evil.com", "").host).toBe("www.nseyagroup.com");
    expect(canonicalUrl("/about", "?x=1").href).toBe("https://www.nseyagroup.com/about?x=1");
  });
});

describe("sign out on every device", () => {
  it("cannot be undone by a stale write", () => {
    expect(keepSessionVersion({ sessionVersion: 3 }, { sessionVersion: 2, name: "x" })).toEqual({ sessionVersion: 3, name: "x" });
    expect(keepSessionVersion({ sessionVersion: 3 }, { name: "x" })).toEqual({ sessionVersion: 3, name: "x" });
    expect(keepSessionVersion({}, { name: "x" })).toEqual({ name: "x" });
    expect(keepSessionVersion({ sessionVersion: 1 }, { sessionVersion: 2 })).toEqual({ sessionVersion: 2 });
  });
});
