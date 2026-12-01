# Architecture: frontend, backend and shared

One Next.js app, one Vercel deployment, split into three areas with enforced boundaries. Forms still post to server actions, so they work without JavaScript.

```
src/
  app/        Routes only: pages, layouts, API route handlers, metadata files.
              The composition layer: may import from all three areas.
  frontend/   What renders: components, client hooks, component CSS.
  backend/    Server-only code.
    actions/    Server actions the forms call ("use server"; async exports only).
    forms/      Record store, email, uploads and blob storage, spam check, tokens, event log.
    suppliers/  Supplier sign-in, daily jobs, CONSTRUX export, Companies House and Environment Agency lookups.
  shared/     Used by both sides; no server-only code, no browser-only code.
    content/    Typed content (companies, services, sectors, vacancies, policies, settings).
    cms.ts      The only reader of content (replace this to move to Payload CMS).
    forms/      Field types, validation helpers, zod schemas, option lists, upload rules.
    suppliers/  Supplier catalogue, rules, ticket gates, minimums and checks.
    schema.ts   JSON-LD builders.  format.ts  Date and money formatting.
  middleware.ts  Domain redirects (must stay at src/ for Next.js).
```

## Rules (ESLint `no-restricted-imports`, in `eslint.config.mjs`)

| Area | May import | Must not import |
| --- | --- | --- |
| `src/shared` | `src/shared`, packages | `src/frontend`, `src/backend`, `src/app`, `server-only` |
| `src/frontend` | `src/frontend`, `src/shared`, **`src/backend/actions` only** | the rest of `src/backend`, `src/app`, `server-only` |
| `src/backend` | `src/backend`, `src/shared` | `src/frontend`, `src/app` |
| `src/app` | everything | — |

`npm run lint` fails on any breach, so the boundaries cannot drift. Two further guards: every backend module that touches secrets, storage or email starts with `import "server-only"` (the build fails if a client component pulls it in), and a `"use server"` module exports only async functions (put schemas and constants in `src/shared`).

## Where to put new code

- A new page: `src/app/<route>/page.tsx`, built from components in `src/frontend/components`.
- A new form: the component in `src/frontend/components/forms`, its schema and options in `src/shared/forms`, its server action in `src/backend/actions`, using `src/backend/forms` for storage and email.
- New content: a typed file in `src/shared/content`, read only through `src/shared/cms.ts`.
- Anything both the browser and the server need (types, option lists, validation): `src/shared`.

## Checks before a release

1. `npm run typecheck && npm run lint && npm test && npm run build` (the same as CI).
2. `BASE=http://localhost:3000 node scripts/qa.mjs`: accessibility (axe), 320px overflow, legal footer, meta lengths and banned words on every sitemap page.
3. Form smoke test in a real browser, against a local production build with a throwaway database:
   ```bash
   node scripts/smtp-sink.mjs ./storage/mail.jsonl &
   DATABASE_URL=<local test db> SMTP_URL=smtp://127.0.0.1:2525 SESSION_SECRET=x UPLOAD_SECRET=y npm start &
   BASE=http://localhost:3000 node scripts/smoke-forms.mjs
   ```
   It sends an enquiry with an attachment (with and without JavaScript), a contact message, an SEO spam message (must be dropped), a supplier application start and a job application with a CV. It refuses to run against the live domain.
