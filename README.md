# Nseya Group Construction — group website

Phase 1 ("Minimum Credible Site") of the group website, built to the *Website Requirements Specification* of 24 November 2026. See `CLAUDE.md` for the rules every change must follow.

## Run it locally

```bash
npm install
cp .env.example .env.local   # optional: everything works without it in development
npm run dev                  # http://localhost:3000
```

Without `DATABASE_URL`, form records go to `storage/dev-db.json` and emails to `storage/outbox/`. Set `SHOW_DRAFTS=1` to see draft vacancies and other draft content.

With PostgreSQL:

```bash
export DATABASE_URL=postgresql://user@localhost:5432/nseya
npm run db:migrate
```

## Checks

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

## Where things live

The code is split into frontend, backend and shared, with boundaries enforced by lint: see [docs/architecture.md](docs/architecture.md).


| What | Where |
| --- | --- |
| Legal-entity footer, contact details, leadership | `src/shared/content/settings.ts` |
| Companies, services, sectors | `src/shared/content/companies.ts`, `services.ts`, `sectors.ts` |
| Vacancies | `src/shared/content/vacancies.ts` |
| Policies and accreditations | `src/shared/content/policies.ts` |
| Design tokens and components CSS | `src/app/globals.css` |
| Pages and API routes (Next.js) | `src/app/` |
| Components, client hooks, component CSS | `src/frontend/components/` |
| Server actions the forms call | `src/backend/actions/` |
| Form engine (store, email, uploads, spam, tokens, log) | `src/backend/forms/` |
| Supplier jobs, sign-in, Companies House and Environment Agency checks | `src/backend/suppliers/` |
| Content, CMS reader, types, schemas, supplier rules (used by both sides) | `src/shared/` |
| Daily job (reminders, retention, CONSTRUX export) | `src/app/api/cron/daily` |

Search the code for `TO CONFIRM` for everything that needs an answer from Justin before launch.
