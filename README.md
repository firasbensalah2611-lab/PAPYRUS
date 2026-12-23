# PAPYRUS

Study. Print. Collect. The website, student store, printing service and shop dashboard for two shops in Sfax, Tunisia. French, Arabic (right to left) and English.

- **Customers**: general shop, printing studio with calculator, PDF upload, reservations, order tracking.
- **Medical students**: their own world, organised University, Year, Subject, with packages and an account.
- **Team**: 22-module dashboard at `/fr/admin` for one owner, managers and employees.

Payment is cash at pickup. Nothing is charged online.

| Guide | For |
| --- | --- |
| [docs/LAUNCH.md](docs/LAUNCH.md) | Putting the site online, step by step, with the launch checklist |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Daily use, backups, recovery, security |
| [docs/WHATSAPP.md](docs/WHATSAPP.md) | Message templates to submit to Meta |

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, Storage), Resend, WhatsApp Business Cloud API.

## Run it on a computer

Needs Node.js 22 or later and Docker.

```bash
npm install
npx supabase start          # local database, with test products
cp .env.example .env.local  # then paste the values that `npx supabase status` prints
npm run dev                 # http://localhost:3000
npm run create-owner -- owner@example.com "Full Name"
```

## Checks

```bash
npm run typecheck
npm run lint
npm test                    # unit and database tests (local Supabase must be running)
npm run build
npx playwright install chromium && npm run test:e2e   # whole journeys in a real browser
```

Tests refuse to run against anything other than a local database.

## Where things are

| Path | What |
| --- | --- |
| `supabase/migrations` | Tables, business rules, security policies, starting content |
| `supabase/seed.sql` | Local test products. Never sent to the live site |
| `src/app/[locale]` | Pages. `(customer)`, `student`, `(shared)`, `admin` |
| `src/app/actions` | Everything the browser may ask the server to do |
| `src/lib/admin/resources.ts` | The simple lists of the dashboard, described as data |
| `src/i18n/messages` | All wording, each line as [French, Arabic, English] |
| `scripts/create-owner.ts` | Creates the first owner once |

Prices, stock, payments and permissions are decided inside the database (`supabase/migrations/*_functions.sql`). The browser only sends product ids and quantities. Amounts are whole millimes.
