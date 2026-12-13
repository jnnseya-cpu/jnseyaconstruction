# Security and automated monitoring

No website can be made impossible to attack. This one is built so that the common attacks fail, abuse is limited and logged, and problems are found and raised automatically. Review this page after any change to forms, uploads, sign-in or exports.

## Defences in the code

| Threat | Defence | Where |
| --- | --- | --- |
| Using the forms to email phishing or spam in our name | Acknowledgements never repeat the visitor's message; names and roles are used only when they look like plain names, never a domain name (`greeting`, `plainLabel`); at most 4 emails a day to any outside address from public forms, counted per person ("+tags" and Gmail dots ignored) | `src/backend/forms/email.ts`, `ratelimit.ts` |
| Form flooding and bots | Honeypot, Cloudflare Turnstile (once keys are set; the token's hostname must be ours; a non-verdict answer is a fail), content filter for SEO pitches and look-alike domains, at most 20 submissions an hour per IP address (an IPv6 /64 counts as one), silent "thank you" after that | `src/backend/forms/spam.ts`, `spam-content.ts`, `ratelimit.ts` |
| Slow-request attacks on the spam filter | Any field over 20,000 characters, or a form over 60,000, is dropped before any pattern runs; patterns are bounded so they stay linear; server actions accept at most 5MB | `spam-content.ts`, `next.config.ts` |
| Alert-inbox flooding | At most one alert email per event and context per hour | `log.ts` |
| Faked IP addresses to dodge limits | IP taken only from `x-real-ip` / `x-forwarded-for`, which Vercel sets and visitors cannot forge | `ratelimit.ts` (`clientIp`) |
| Upload abuse and cost | Signed one-file upload tickets (exact size and type, 15 minutes), each receipt usable once, every claimed file stored under a new id (a re-used upload URL can never replace a file already attached to a record), file-signature check, extension allow-list using own keys only, 1-day expiry of unclaimed uploads (bucket rule plus a daily sweep), at most 40 tickets an hour per IP; files from rejected or replaced supplier steps are deleted | `uploads.ts`, `blob.ts`, `upload-actions.ts`, `actions/supplier.ts` |
| Virus scanning | With `CLAMAV_URL` set, a file is "clean" only on an explicit "not infected" answer; errors, timeouts (15 s) and unknown answers leave it "pending" | `uploads.ts` (`scan`) |
| Open redirect through the extra domains | Redirects always go to https://www.nseyagroup.com; the path is set, never parsed, so `//evil.com` stays on our host | `src/middleware.ts`, `src/shared/redirects.ts` |
| Lookup quota abuse (Companies House, Environment Agency) | At most 60 lookups an hour per IP | `src/app/api/*/route.ts` |
| Account takeover | Single-use sign-in links consumed atomically by POST, 32-byte tokens stored only as hashes, httpOnly Secure SameSite cookies, sign-out revokes every session on every device (`sessionVersion`, which the store never lets go down, so a stale write cannot revive a session) | `src/backend/suppliers/auth.ts`, `data.ts`, `store.ts` |
| Supplier address squatting | An application continues only from the link emailed to the address (proves the address); one supplier record per email address | `actions/supplier.ts` |
| Sign-in lock-out and address probing | Sign-in links have their own limits (5 an hour per address per IP, 30 an hour per address), apart from the public-form email limit; links are created and sent after the response, so a registered address answers no slower than an unknown one | `actions/supplier.ts`, `actions/admin.ts`, `ratelimit.ts` |
| Staff area (`/admin`) | Allow-listed email sign-in links (`ADMIN_EMAILS`), single-use and consumed by POST, 12-hour sessions limited to `/admin`, sign-out on every device; same answer for unknown addresses; recipients masked in the delivery log | `src/backend/admin/auth.ts`, `src/backend/actions/admin.ts` |
| Personal-data exports | Separate `EXPORT_SECRET` (32+ characters, no fallback), 404 for anyone else, every download logged with a row count; daily CONSTRUX files deleted after 30 days | `careers/export`, `api/cron/construx-export`, `blob.ts` |
| Health page telling attackers which defence is off | Public answer is only ok/degraded; the detail needs `HEALTH_TOKEN` | `api/health` |
| Leaked database copy | Talent-pool renewal and job-alert unsubscribe tokens stored only as hashes (like every other token) | `actions/careers.ts` |
| Tokens leaking to analytics | GA4 receives the page path only, never the query string | `CookieConsent.tsx` |
| Newsletter abuse | Confirmation needs a button press (email scanners cannot confirm); confirmed subscribers are never changed by a new sign-up | `actions/newsletter.ts` |
| Injection | Parameterised SQL only; plain-text emails; JSON-LD escaped; CSV formula injection guarded | `store.ts`, `schema.ts`, exports |
| Clickjacking, sniffing, downgrade, cross-window attacks | HSTS (preload), CSP, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, nosniff, COOP, strict Permissions-Policy, `upgrade-insecure-requests` | `next.config.ts` |
| Personal data in logs | Logs carry form names, references, rule names and counts only; rate-limit counters store keyed hashes, never raw IPs or emails | `log.ts`, `ratelimit.ts` |

Known trade-off: the CSP allows inline scripts because Next.js injects its own bootstrap scripts into statically generated pages. A nonce-based CSP would make every page server-rendered on each request (slower, more costly). Revisit if the site gains user-generated content.

## Automation (GitHub Actions)

| Workflow | When | What it does |
| --- | --- | --- |
| CI (`ci.yml`) | Every push to main and every pull request | Typecheck, lint (including the frontend/backend/shared boundaries), tests, build, Lighthouse |
| Security (`security.yml`) | Every push and pull request, and weekly | Fails on high or critical advisories in shipped dependencies; Semgrep static analysis for injection, XSS, secrets and unsafe workflow patterns |
| Dependabot (`dependabot.yml`) | Weekly (npm), monthly (actions) | Opens pull requests with updates, tested by CI and Security. Major Next.js/React upgrades are excluded (planned by hand) |
| Site health (`site-health.yml`) | Every 6 hours | Checks pages, security headers, redirects, robots.txt, database, email, the human check and certificate expiry on the live site. Opens one `site-health` issue when something is wrong and closes it when fixed |
| Claude auto-fix (`claude-auto-fix.yml`) | When someone with write access labels an issue `auto-fix`, or an owner, member or collaborator writes `@claude` | Claude investigates, fixes on a branch and opens a pull request. It has no web access and no free shell (file edits and the project checks only), because issue text is untrusted. It never merges: a person reviews and merges, because merging to main deploys the live site |

Fixes are automated up to the pull request; the merge is always a person's decision (project rule: no production deploy without Justin's go-ahead).

## Things only the owner can do

1. Repository (still to do as of 12 Dec 2026: the repository is public, its default branch is a `claude/` working branch and `main` is unprotected): make it **private**; set the default branch to `main` (Dependabot and scheduled checks follow the default branch); set Settings → Actions → General → Workflow permissions to read-only; protect `main` (no force pushes or deletion; require CI and Security to pass); set the default branch to `main`; turn on Dependabot alerts and security updates.
2. Two-factor authentication on GitHub, Vercel, Neon, AWS, Cloudflare, Hostinger and Microsoft 365. Use an authenticator app, not SMS.
3. Vercel: Settings → Security → enable **Attack Challenge Mode** if the site is ever flooded; keep preview deployments protected.
4. AWS: no root access keys; MFA on the root user; the site's access key limited to the one bucket.
5. Secrets: only in Vercel's environment variables, never in chat, email or the repository. Rotate any secret that has been shared, and rotate `SESSION_SECRET`, `UPLOAD_SECRET`, `CRON_SECRET` and `EXPORT_SECRET` once a year.
6. Vercel previews: give the Preview environment its own database, bucket, SMTP account, `SESSION_SECRET` and `EXPORT_SECRET` (never production values), and keep Deployment Protection (Vercel Authentication) on for previews, so code on a branch can never reach production data.
7. Set `ADMIN_EMAILS` in Vercel to named staff addresses only (not the shared contact@ inbox).
8. Add `HEALTH_TOKEN` (32+ random characters) in Vercel and as a GitHub repository secret, so the health check can say which part is down.
9. Virus scanning: set `CLAMAV_URL` to a ClamAV REST scanner; until then uploads stay "pending".
10. Claude auto-fix: install the Claude GitHub App (`/install-github-app` in Claude Code) and add the repository secret `ANTHROPIC_API_KEY`. Usage is billed per run.
