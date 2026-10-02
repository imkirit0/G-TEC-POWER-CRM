# G-TEC POWER CRM

Lead and admissions CRM for **G-TEC Education**, replacing Salesmax. Every enquiry from every G-TEC centre (Facebook Lead Ads, WhatsApp, website forms, the API, bulk uploads) lands in one pipeline, is routed to the right centre and counsellor, and is followed up to enrolment and payment. All G-TEC courses are supported, with eLessons as one programme among them.

One Next.js app, one Postgres database, one background worker. Centre isolation and contact privacy are enforced by Postgres row-level security, not by the app.

Spec: [docs/PRD.pdf](docs/PRD.pdf) · What G-TEC must still supply: [docs/NEEDED.md](docs/NEEDED.md) · Per-requirement status: [docs/ROADMAP.md](docs/ROADMAP.md)

## Where it runs

| Part | Where |
|---|---|
| Web app | Vercel, region `bom1` (Mumbai), deployed from `main` |
| Database | Supabase Postgres |
| Worker (`pnpm worker`) | Not on Vercel. Must run as a separate long-lived Node process (imports, inbound events, exports, SLA and automation timers) |

Meta, WhatsApp and payment integrations are built and tested against mocks; each needs its credentials (NEEDED.md) and a first live run.

## Roles and what they see

Sign in with **centre code + username + password**. HQ leaves the centre code blank; ASOs and Area Managers type their district code.

| Role (label in app) | Internal role | Scope | Contact details (phone, email, WhatsApp) |
|---|---|---|---|
| Super Admin | `SUPERADMIN` | Whole organisation | Everything |
| Admin Manager (HQ Admin) | `HQ_ADMIN` | Whole organisation | Everything |
| PRO (HQ counsellor) | `HQ_COUNSELLOR` | Leads assigned to them | Everything |
| ASO | `DISTRICT_MANAGER` | One district | **None** |
| Area Manager | `DISTRICT_MANAGER` + `is_area_manager` | One district, same permissions as ASO | **None** |
| Center Director | `CENTRE_ADMIN` | One centre | Full |
| Counsellor | `COUNSELLOR` | Own leads in one centre (or all, per centre setting) | Full |

- "None" means no digits at all: phone, alternate phones, email, WhatsApp number, DNC numbers and exports come back empty, and phone search is refused. This follows the `leads.view_phone` permission, enforced in the database views.
- Every permission can be changed per role by the Super Admin under **Admin → Roles & permissions**.
- HQ Admin and Super Admin must set up 2FA (any authenticator app).

## What's in it

- **Leads**: ingestion gate (E.164 phones, dedupe, cross-centre conflicts, Do Not Contact, consent), smart views, saved views, lead drawer with call outcome first on phones, bulk actions, transfers, merge, erasure.
- **Follow-up engine**: dispositions, cadences, calling-hours clamp, 15-minute and 24-hour SLA alerts with HQ pull-back, rechurn of repeat enquiries.
- **Routing**: HQ distribution rules, centre round-robin, workload panel.
- **Pipeline and money**: opportunities kanban, course catalogue, payment links, payment webhooks, payouts.
- **Conversations and automation**: WhatsApp inbox with 24-hour session windows, templates, broadcasts, automation rules.
- **Reports and exports**: every dashboard number links to the leads behind it; exports are audited and phone-masked by permission.
- **Admin**: districts, centres, users, permissions, lead configuration, custom properties, integrations, inbound event replay, Salesmax import, audit log, system health.
- **PWA**: installable, with web push notifications.

## Look and feel

G-TEC Education branding: logo blue `#014282`, cap red `#e31e25`, navy sidebar. Official logo in `public/gtec-logo.png` (plus `gtec-logo-clear.png` for dark backgrounds) and the square icon in `public/icon.png`. Details in [docs/DESIGN.md](docs/DESIGN.md).

## Local setup

Needs Node >= 23.6, pnpm and PostgreSQL 15+ running locally.
```sh
pnpm install
createdb elessons_dev && createdb elessons_test
cp .env.example .env            # local trust auth works with the defaults
pnpm db:migrate && pnpm db:seed
pnpm test                       # 98 tests (isolation, leads, engine, integrations, courses); must be green
pnpm dev                        # web app
pnpm worker                     # background worker, in a second terminal
```

### Test accounts (development seed only)

Every seeded account uses the password **`dev-only-password-1`** (override with `SEED_PASSWORD` before `pnpm db:seed`). The seed refuses to run on any database not ending in `_dev` or `_test`.

| Role | Centre code field | Username |
|---|---|---|
| Super Admin | *(blank)* | `superadmin` |
| HQ Admin | *(blank)* | `hqadmin` |
| PRO | *(blank)* | `hqcounsellor` |
| ASO | ASO code: `TVM`, `KLM`, `PTA`, `IDK`, `KTM`, `ALP`, `EKM`, `TSR`, `PKD`, `MLP`, `CLT`, `WYD`, `KNR` or `LKD` | `manager` |
| Center Director | any centre, e.g. `KL7-7` | `admin` |
| Counsellor | any centre, e.g. `KL7-7` | `counsellor1`, `counsellor2` |

Centres: the real 235 G-TEC centres and 14 ASOs, loaded by migration `0030_gtec_centres.sql` (`KL1-4` Palayam … `LD-2` Kavaratti). Sample leads are in `KL7-7`, `KL7-1`, `KL11-3` and `KL1-4`. `KL7-7` round-robins new leads between its two counsellors; every other centre sends them to its Center Director. Area Managers are not seeded; create one under **Admin → Users**.

## Deploying a change

1. **Database first.** Migrations are not run by Vercel. Apply new files in `db/migrations/` with `pnpm db:migrate` (uses `MIGRATE_DATABASE_URL`, the schema-owner connection). Code that needs a new column will fail until its migration is applied.
2. **Then push to `main`.** Vercel builds and deploys the web app.
3. Restart the worker if `worker/` changed.

Full procedure, environment variables and backups: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [.env.example](.env.example).

## Webhook endpoints

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET/POST /api/webhooks/meta` | X-Hub-Signature-256 (app secret) | Lead Ads leadgen |
| `GET/POST /api/webhooks/whatsapp` | X-Hub-Signature-256 | Messages and delivery statuses |
| `POST /api/webhooks/payment?gateway=generic\|razorpay\|stripe` | X-Signature = HMAC-SHA256(raw body, connection secret) | Payment events |
| `POST /api/webhooks/site` | Bearer API key | Website forms, LMS events |
| `POST /api/v1/leads` | Bearer API key | Generic lead API |

Every endpoint verifies the request, stores the raw event and returns; the worker processes it. Bodies over 1 MB are rejected (413).

## Docs

[ARCHITECTURE](docs/ARCHITECTURE.md) · [DATABASE](docs/DATABASE.md) · [SECURITY](docs/SECURITY.md) · [DESIGN](docs/DESIGN.md) · [TESTING](docs/TESTING.md) · [DEPLOYMENT](docs/DEPLOYMENT.md) · [INTEGRATIONS](docs/INTEGRATIONS.md) · [MIGRATION](docs/MIGRATION.md) (Salesmax) · [NEEDED](docs/NEEDED.md) · [ROADMAP](docs/ROADMAP.md)

## Troubleshooting

- **Every page errors after a deploy**: a migration in `db/migrations/` hasn't been applied to that database. Run `pnpm db:migrate`.
- **Import stuck on "running" or export stuck on "queued"**: the worker isn't running.
- **An ASO sees no phone numbers**: intended. Grant `See unmasked phone numbers` under Roles & permissions if that ever changes.
- **`permission denied for table …`**: expected when querying outside `withTenant()`; the login role has no table grants by design.
- **Every page empty after login**: the database was migrated but has no org/users, or the user's centre or district is deactivated.
- **Tests pass suspiciously after a policy change**: confirm the first test (`genuinely unprivileged`) ran. A superuser connection bypasses RLS.
