// Live-site health check, run every 6 hours by .github/workflows/site-health.yml.
// Usage: node scripts/health-check.mjs [https://www.nseyagroup.com] [report.md]
// Exit code 1 and a Markdown report when anything is wrong. Read-only: it never submits a form.
import tls from "node:tls";
import { writeFileSync } from "node:fs";

const BASE = (process.argv[2] ?? "https://www.nseyagroup.com").replace(/\/$/, "");
const REPORT = process.argv[3] ?? "health-report.md";
const host = new URL(BASE).hostname;
const problems = [];
const passed = [];
const ok = (msg) => passed.push(msg);
const bad = (msg) => problems.push(msg);

async function get(url, opts = {}) {
  const started = Date.now();
  const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15000), headers: { "user-agent": "nseya-health-check" }, ...opts });
  return { res, ms: Date.now() - started };
}

const PAGES = ["/", "/consultancy", "/construction", "/etablix", "/services", "/contact", "/careers", "/careers/vacancies", "/suppliers", "/suppliers/apply", "/sitemap.xml", "/robots.txt"];
for (const path of PAGES) {
  try {
    const { res, ms } = await get(BASE + path);
    if (res.status !== 200) bad(`\`${path}\` returned **${res.status}**`);
    else if (ms > 5000) bad(`\`${path}\` took ${ms} ms (over 5 s)`);
    else ok(`${path} ${res.status} in ${ms} ms`);
  } catch (e) {
    bad(`\`${path}\` did not answer: ${e.name}`);
  }
}

try {
  const { res } = await get(BASE + "/");
  const required = ["strict-transport-security", "content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"];
  const missing = required.filter((h) => !res.headers.get(h));
  if (missing.length) bad(`Security headers missing on the home page: ${missing.join(", ")}`);
  else ok("security headers present");
  if (res.headers.get("x-powered-by")) bad("`X-Powered-By` header is exposed");
} catch (e) {
  bad(`Could not read home page headers: ${e.name}`);
}

try {
  const { res } = await get(BASE + "/robots.txt");
  const txt = await res.text();
  if (/^Disallow:\s*\/\s*$/m.test(txt)) bad("`robots.txt` blocks search engines (`Disallow: /`). Check `SITE_ENV=production` in Vercel.");
  else ok("robots.txt allows indexing");
} catch (e) {
  bad(`robots.txt check failed: ${e.name}`);
}

try {
  // HEALTH_TOKEN (GitHub secret) unlocks the detail; without it the site says only ok/degraded.
  const auth = process.env.HEALTH_TOKEN ? { authorization: `Bearer ${process.env.HEALTH_TOKEN}` } : {};
  const { res } = await get(BASE + "/api/health", { headers: { "cache-control": "no-cache", ...auth } });
  const body = await res.json().catch(() => ({}));
  if (body.database === "down") bad("**Database is not answering**: forms cannot save anything.");
  if (body.email === "missing") bad("**Email is not configured** (`SMTP_URL` in Vercel): nobody receives acknowledgements or alerts.");
  if (body.uploads === "missing") bad("**File uploads are not configured** (no S3 bucket connected in Vercel): CV, certificate and drawing uploads fail.");
  if (body.spamCheck === "missing") bad("**The human check (Cloudflare Turnstile) is not configured**: add `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` in Vercel and redeploy.");
  if (res.status !== 200 && !("database" in body)) bad(`Health endpoint returned ${res.status} (${body.status ?? "no answer"}). Add the HEALTH_TOKEN secret in GitHub and Vercel to see which part is down.`);
  else if (res.status !== 200 && !["down", "missing"].some((v) => [body.database, body.email, body.spamCheck, body.uploads].includes(v))) bad(`Health endpoint returned ${res.status}`);
  if (res.status === 200) ok("database, email, uploads and human check configured");
} catch (e) {
  bad(`Health endpoint did not answer: ${e.name}`);
}

// Other domains must end on the canonical address over HTTPS.
const REDIRECTS = host === "www.nseyagroup.com" ? ["https://nseyagroup.com/", "http://nseyagroup.com/", "http://www.nseyagroup.com/", "https://nseyagroup.co.uk/", "https://nseya.uk/"] : [];
for (const from of REDIRECTS) {
  try {
    const { res } = await get(from);
    if (!res.url.startsWith("https://www.nseyagroup.com/")) bad(`\`${from}\` ends on ${res.url} instead of https://www.nseyagroup.com`);
    else ok(`${from} redirects`);
  } catch (e) {
    bad(`\`${from}\` did not answer: ${e.name}`);
  }
}

// HTTPS certificate: warn two weeks before it expires.
await new Promise((resolve) => {
  const sock = tls.connect({ host, port: 443, servername: host, timeout: 10000 }, () => {
    const cert = sock.getPeerCertificate();
    const days = Math.floor((new Date(cert.valid_to).getTime() - Date.now()) / 86400000);
    if (!sock.authorized) bad(`HTTPS certificate is not trusted: ${sock.authorizationError}`);
    else if (days < 14) bad(`HTTPS certificate expires in ${days} days`);
    else ok(`certificate valid for ${days} days`);
    sock.end();
    resolve();
  });
  sock.on("error", (e) => { bad(`HTTPS connection failed: ${e.code ?? e.name}`); resolve(); });
  sock.on("timeout", () => { bad("HTTPS connection timed out"); sock.destroy(); resolve(); });
});

const when = new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";
const report = problems.length
  ? `**${problems.length} problem${problems.length > 1 ? "s" : ""} found on ${BASE} at ${when}:**\n\n${problems.map((p) => `- ${p}`).join("\n")}\n\n<details><summary>${passed.length} checks passed</summary>\n\n${passed.map((p) => `- ${p}`).join("\n")}\n</details>\n`
  : `All ${passed.length} checks passed on ${BASE} at ${when}.\n`;
writeFileSync(REPORT, report);
console.log(report);
process.exit(problems.length ? 1 : 0);
