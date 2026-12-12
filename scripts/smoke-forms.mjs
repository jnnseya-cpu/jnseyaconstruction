// Browser smoke test of every form path against a running build.
// Usage: BASE=http://localhost:3000 node scripts/smoke-forms.mjs
// Needs a database (DATABASE_URL, or the dev JSON store) and SMTP; for a local run,
// start scripts/smtp-sink.mjs and set SMTP_URL=smtp://127.0.0.1:2525. See docs/architecture.md.
// Submits test records: never point it at the live site.
import { createRequire } from "node:module";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = process.env.BASE ?? "http://localhost:3000";
if (/nseyagroup\.com/.test(BASE)) { console.error("Refusing to submit test forms to the live site."); process.exit(2); }
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const PDF = path.join(mkdtempSync(path.join(tmpdir(), "smoke-")), "test.pdf");
writeFileSync(PDF, "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };

(async () => {
  const b = await chromium.launch();
  for (const js of [true, false]) {
    const ctx = await b.newContext({ javaScriptEnabled: js });
    const p = await ctx.newPage();
    await p.goto(`${BASE}/contact`);
    const f = p.locator("form", { has: p.getByRole("button", { name: "Send my enquiry" }) });
    await f.locator('[name="name"]').fill("Test Person");
    await f.locator('[name="email"]').fill("test.person@example.org");
    await f.locator('[name="message"]').fill("Substation civils for a 5 MW site near Coventry, start in spring.");
    await f.locator('input[name="company"]').first().check();
    const t = f.locator('input[name="enquiryType"]'); if (await t.count()) await t.first().check();
    for (const sel of await f.locator("select[required]").all()) {
      if (!(await sel.inputValue())) await sel.selectOption({ index: 1 });
    }
    await f.locator('input[name="attachment"]').setInputFiles(PDF);
    if (js) await p.waitForTimeout(1500);
    await f.locator('input[name="consent"]').check();
    await f.getByRole("button", { name: "Send my enquiry" }).click();
    const ref = await p.getByText(/NSY-\d{4}-\d{4}/).first().textContent({ timeout: 15000 }).catch(() => null);
    check(`Enquiry with attachment, JavaScript ${js ? "on" : "off"}`, !!ref, ref ?? (await p.locator(".field-error, .error-summary").allTextContents()).join(" | "));
    await ctx.close();
  }

  const ctx = await b.newContext();
  const p = await ctx.newPage();
  // General contact: genuine, then spam
  for (const [label, msg, expectRef] of [
    ["Contact form, genuine message", "Can you price groundworks for a school extension?", true],
    ["Contact form, SEO spam is dropped silently", "Submit your site to Google's search index at indexsubmit.live", false],
  ]) {
    await p.goto(`${BASE}/contact`);
    const f = p.locator("form", { has: p.getByRole("button", { name: "Send message" }) });
    await f.locator('[name="name"]').fill("Sam Example");
    await f.locator('[name="email"]').fill("sam@example.org");
    await f.locator('[name="message"]').fill(msg);
    await f.locator('input[name="consent"]').check();
    await f.getByRole("button", { name: "Send message" }).click();
    await p.waitForTimeout(2500);
    const hasRef = /GEN-\d{4}-\d{4}/.test(await p.content());
    check(label, expectRef ? hasRef : !hasRef && /thank/i.test(await p.content()), expectRef ? "" : "thank-you shown, no reference");
  }

  // Supplier application start
  await p.goto(`${BASE}/suppliers/apply`);
  await p.locator('input[type="email"]').first().fill("buyer@example-trades.co.uk");
  const cons = p.locator('input[name="consent"]'); if (await cons.count()) await cons.first().check();
  await p.getByRole("button", { name: "Start application" }).click();
  await p.waitForTimeout(2500);
  // The resume link is emailed only (proves the address); the page says so.
  check("Supplier application start (link emailed, not shown)", /Check your email/.test(await p.content()) && !/resume=/.test(p.url()), p.url().replace(/resume=[^&]+/, "resume=…"));

  // Job application with CV (direct upload)
  await p.goto(`${BASE}/careers/vacancies/trainee-document-controller-2027/apply`);
  const jf = p.locator("form", { has: p.getByRole("button", { name: "Send application" }) });
  await jf.locator('[name="name"]').fill("Alex Applicant");
  await jf.locator('[name="email"]').fill("alex@example.org");
  await jf.locator('[name="phone"]').fill("07700900123");
  await jf.locator('input[name="rightToWork"][value="yes"]').check();
  const route = jf.locator('input[name="applyRoute"][value="cv"]'); if (await route.count()) await route.check();
  await jf.locator('input[name="cv"]').setInputFiles(PDF);
  await p.waitForTimeout(1500);
  const about = jf.locator('[name="aboutYou"]'); if (await about.count()) await about.fill("Organised and keen to learn.");
  const why = jf.locator('[name="whyConstruction"]'); if (await why.count()) await why.fill("I like seeing things built.");
  await jf.locator('input[name="consent"]').check();
  await p.getByRole("button", { name: "Send application" }).click();
  const app = await p.getByText(/APP-\d{4}-\d{4}/).first().textContent({ timeout: 15000 }).catch(() => null);
  check("Job application with CV upload", !!app, app ?? (await p.locator(".field-error").allTextContents()).join(" | "));

  await b.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})();
