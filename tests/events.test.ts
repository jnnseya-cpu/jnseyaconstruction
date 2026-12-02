import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BRANDS, renderEmailHtml, textSignature } from "@/backend/events/branding";
import { emit, maskEmail, maskPhone, preview, setChannelsOff } from "@/backend/events/engine";
import { TEMPLATES } from "@/backend/events/templates";
import { store } from "@/backend/forms/store";
import { groupLegalEntity } from "@/shared/content/settings";
import { CATEGORIES, CHANNELS, EVENTS } from "@/shared/events/catalogue";

describe("event catalogue", () => {
  it("has unique keys, known categories and channels, and a template for every event", () => {
    const keys = EVENTS.map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const e of EVENTS) {
      expect(CATEGORIES as readonly string[]).toContain(e.category);
      expect(e.channels.length).toBeGreaterThan(0);
      for (const c of e.channels) expect(CHANNELS).toContain(c);
      expect(TEMPLATES[e.key], e.key).toBeDefined();
    }
    expect(Object.keys(TEMPLATES).sort()).toEqual([...keys].sort());
  });

  it("renders every template from its sample with no gaps, and a short text fit for SMS", () => {
    for (const e of EVENTS) {
      const r = TEMPLATES[e.key].render(TEMPLATES[e.key].sample);
      expect(r.subject, e.key).toBeTruthy();
      expect(r.text, e.key).toBeTruthy();
      expect(`${r.subject}${r.text}${r.short}`, e.key).not.toMatch(/undefined|\[object/);
      expect(r.short.length, e.key).toBeLessThanOrEqual(320);
    }
  });

  it("never echoes a suspicious name into an email", () => {
    const r = TEMPLATES["enquiry.received"].render({ name: "Click https://evil.example now", ref: "NSY-2026-0001" });
    expect(r.text).not.toContain("evil.example");
    expect(r.text.startsWith("Hello,")).toBe(true);
  });
});

describe("branded email", () => {
  it("escapes HTML, links URLs and carries the legal entity from settings", () => {
    const html = renderEmailHtml({ company: "group", subject: "Test <b>", text: "Hi <script>alert(1)</script>\n\nSee https://www.nseyagroup.com/contact." });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain('<a href="https://www.nseyagroup.com/contact"');
    expect(html).toContain(groupLegalEntity.companyNumber);
    expect(html).toContain(BRANDS.group.logo);
  });

  it("brands ETABLIX emails with its logo, amber and the etablix.com link", () => {
    const html = renderEmailHtml({ company: "etablix", subject: "x", text: "y" });
    expect(html).toContain("/brand/etablix-logo.png");
    expect(html).toContain("#F2A20C");
    expect(html).toContain("Visit etablix.com");
    expect(textSignature("etablix")).toContain("Visit etablix.com");
  });

  it("previews every event for every company", () => {
    for (const e of EVENTS) for (const c of Object.keys(BRANDS) as (keyof typeof BRANDS)[]) expect(preview(e.key, c)?.html).toContain("<!doctype html>");
  });
});

describe("event engine", () => {
  const cwd = process.cwd();
  beforeAll(() => {
    // The development file store and email outbox write under the working directory.
    process.chdir(mkdtempSync(path.join(tmpdir(), "nseya-events-")));
    delete process.env.DATABASE_URL;
    delete process.env.SMTP_URL;
  });
  afterAll(() => process.chdir(cwd));

  const to = { email: "chris@example-trades.co.uk", phone: "+44 7700 900123", supplierId: "sup-1" };
  const data = TEMPLATES["supplier.document_expiring"].sample;

  it("fans one event out: email and in-app live, SMS and WhatsApp in sandbox, all recorded", async () => {
    const results = await emit("supplier.document_expiring", { to, data });
    const by = Object.fromEntries(results.map((r) => [r.channel, r.status]));
    expect(by).toEqual({ email: "sent", inapp: "sent", sms: "sandbox", whatsapp: "sandbox" });
    const deliveries = await store().list("delivery");
    expect(deliveries.length).toBe(4);
    expect(JSON.stringify(deliveries)).not.toContain("chris@example-trades.co.uk");
    const feed = await store().list<{ supplierId: string; title: string }>("notification");
    expect(feed[0].data.supplierId).toBe("sup-1");
  });

  it("honours a switched-off channel, except for mandatory events", async () => {
    await setChannelsOff(to.email, ["sms"]);
    const optional = await emit("supplier.document_expiring", { to, data });
    expect(optional.find((r) => r.channel === "sms")?.status).toBe("skipped");
    const mandatory = await emit("supplier.suspended", { to, data: TEMPLATES["supplier.suspended"].sample });
    expect(mandatory.find((r) => r.channel === "sms")?.status).toBe("sandbox");
  });

  it("never lets a recipient switch off email or in-app", async () => {
    await setChannelsOff(to.email, ["email", "inapp", "whatsapp"]);
    const r = await emit("supplier.document_expiring", { to, data });
    expect(r.find((x) => x.channel === "email")?.status).toBe("sent");
    expect(r.find((x) => x.channel === "whatsapp")?.status).toBe("skipped");
  });

  it("routes dashboard tests through every channel: staff feed for in-app, sandbox for the rest", async () => {
    const r = await emit("supplier.order_blocked", { to: { email: "staff@example.com" }, data: TEMPLATES["supplier.order_blocked"].sample, test: true });
    expect(Object.fromEntries(r.map((x) => [x.channel, x.status]))).toEqual({ email: "sent", inapp: "sent", sms: "sandbox", whatsapp: "sandbox" });
    expect(r.every((x) => x.test)).toBe(true);
  });

  it("refuses unknown events and masks recipients", async () => {
    await expect(emit("no.such.event", { to, data: {} })).rejects.toThrow();
    expect(maskEmail("justin.n@nseyagroup.com")).toBe("j***@nseyagroup.com");
    expect(maskPhone("+44 7700 900123")).toBe("•••• 123");
  });
});
