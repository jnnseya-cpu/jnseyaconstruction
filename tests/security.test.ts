import { afterEach, describe, expect, it } from "vitest";
import { greeting, plainLabel } from "@/backend/forms/email";
import { LIMITS, limitKey } from "@/backend/forms/ratelimit";
import { exportAuthorised } from "@/backend/suppliers/auth";

describe("emails to addresses typed into public forms", () => {
  it("greets real names, including accents, hyphens and apostrophes", () => {
    expect(greeting("Justin Nseya")).toBe("Dear Justin Nseya,");
    expect(greeting("Zoë O'Brien-Smith")).toBe("Dear Zoë O'Brien-Smith,");
  });
  it("drops a name that carries links or other text", () => {
    expect(greeting("Click https://evil.example to verify")).toBe("Hello,");
    expect(greeting("Your account is locked, call 0800 000 000")).toBe("Hello,");
    expect(greeting("")).toBe("Hello,");
    expect(greeting("x".repeat(61))).toBe("Hello,");
  });
  it("keeps a plain role and replaces anything suspicious", () => {
    expect(plainLabel("Trainee document controller (apprenticeship)", "a role with us")).toBe("Trainee document controller (apprenticeship)");
    expect(plainLabel("site manager, see www.evil.example", "a role with us")).toBe("a role with us");
    expect(plainLabel("reset at evil.co", "a role with us")).toBe("a role with us");
  });
});

describe("rate limit keys", () => {
  it("hash the subject (no raw IP or email stored) and change with the window", () => {
    const k = limitKey("form-ip", "203.0.113.7", 0);
    expect(k).toMatch(/^rl:form-ip:[0-9a-f]{32}:0$/);
    expect(k).not.toContain("203.0.113.7");
    expect(limitKey("form-ip", "203.0.113.7", LIMITS["form-ip"].windowSec * 1000)).toMatch(/:1$/);
  });
  it("treat email addresses case-insensitively", () => {
    expect(limitKey("email-to", "Victim@Example.org", 0)).toBe(limitKey("email-to", "victim@example.org", 0));
  });
});

describe("personal-data exports", () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });
  it("are refused without EXPORT_SECRET, with a short one, or with the cron secret", () => {
    process.env.CRON_SECRET = "c".repeat(40);
    delete process.env.EXPORT_SECRET;
    expect(exportAuthorised(`Bearer ${"c".repeat(40)}`)).toBe(false);
    process.env.EXPORT_SECRET = "short";
    expect(exportAuthorised("Bearer short")).toBe(false);
    process.env.EXPORT_SECRET = "e".repeat(40);
    expect(exportAuthorised(`Bearer ${"c".repeat(40)}`)).toBe(false);
    expect(exportAuthorised(null)).toBe(false);
  });
  it("are allowed with the right export secret", () => {
    process.env.EXPORT_SECRET = "e".repeat(40);
    expect(exportAuthorised(`Bearer ${"e".repeat(40)}`)).toBe(true);
  });
});

describe("upload storage settings", () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });
  it("recognise the Vercel Marketplace S3 integration's variable names", async () => {
    delete process.env.S3_BUCKET;
    process.env.S3_BUCKET_NAME = "s3-example-bucket";
    process.env.AWS_ROLE_ARN = "arn:aws:iam::000000000000:role/Vercel/example";
    const { usesS3 } = await import("@/backend/forms/blob");
    expect(usesS3()).toBe(true);
    delete process.env.S3_BUCKET_NAME;
    expect(usesS3()).toBe(false);
  });
});

describe("Turnstile human check", () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });
  it("is enforced only when the secret and a site key (either name) are both set", async () => {
    const { turnstileEnabled, turnstileSiteKey } = await import("@/shared/forms/turnstile");
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    delete process.env.TURNSTILE_SITE_KEY;
    process.env.TURNSTILE_SECRET_KEY = "secret";
    expect(turnstileEnabled()).toBe(false); // secret alone would block every visitor
    process.env.TURNSTILE_SITE_KEY = "site";
    expect(turnstileSiteKey()).toBe("site");
    expect(turnstileEnabled()).toBe(true);
    delete process.env.TURNSTILE_SITE_KEY;
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "public-site";
    expect(turnstileEnabled()).toBe(true);
  });
});
