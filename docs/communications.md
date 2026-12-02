# Communication events

Every message the website sends goes through one event engine. One call fans an event out to its channels and records each delivery.

| Part | Where |
| --- | --- |
| Catalogue (event key, category, audience, severity, channels, mandatory) | `src/shared/events/catalogue.ts` |
| Templates (subject, email text, short text for in-app/SMS/WhatsApp/push, sample data) | `src/backend/events/templates.ts` |
| Branded HTML email (logo, brand colour, legal footer from settings) | `src/backend/events/branding.ts` |
| Engine: `emit(key, { to, data, company })` | `src/backend/events/engine.ts` |
| In-app feeds and delivery statistics | `src/backend/events/feed.ts` |
| Staff dashboard | `/admin/communications` |

## Channels

| Channel | State | Notes |
| --- | --- | --- |
| Email | Live | SMTP (`SMTP_URL`). Branded HTML plus plain text. Per-recipient limit for addresses typed into public forms. |
| In-app | Live | Supplier account "Messages"; staff dashboard "Staff notifications". |
| SMS | Sandbox | Built and recorded ("sandbox") until a provider is connected. |
| WhatsApp | Sandbox | As SMS. |
| Push | Sandbox | Staff devices, once a provider is connected. |

Suppliers can switch SMS and WhatsApp off in their account. Email and in-app cannot be switched off, and **mandatory** events (security, compliance, transactional) ignore every opt-out.

## Staff dashboard

`/admin/communications` shows the catalogue, channel coverage, delivered/attempted counts (30 days), staff notifications and recent deliveries (recipients masked, kept 90 days). **Template QA** previews any event with any company's branding, and **Send test to me** fires it to the signed-in staff member across all its channels (marked "[Test]").

Sign-in: `/admin/sign-in` sends a one-time link to addresses on the allow-list only. Set `ADMIN_EMAILS` in Vercel (comma-separated); without it the allow-list is justin.n@ and contact@. Sessions last 12 hours, are limited to `/admin`, and "Sign out on every device" revokes them all.

## Adding an event

1. Add it to `EVENTS` in the catalogue (pick channels and whether it is mandatory).
2. Add its template and sample data in `templates.ts`.
3. Call `emit("your.event", { to: { email, phone, supplierId }, data, company })` from the backend.
4. `npm test` checks every event has a template that renders cleanly for every company.

## Connecting SMS, WhatsApp or push later

Each needs a provider account and its keys in Vercel. The engine already decides recipients, preferences and logging; only the sandbox branch in `engine.ts` is replaced by the provider call.
