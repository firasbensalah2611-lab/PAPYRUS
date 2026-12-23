# Running PAPYRUS

## A normal day

1. **More > Cash Register**: open the register with the opening float.
2. **Orders** (the first page): every new order arrives here by itself, with the customer, the PDF, the options and the price box together. Open the PDF, type the price, press "Send the price". Then one button per step: "It's ready, tell the customer", then take the money and hand over. The customer accepts or declines on their order page, and nothing is printed before that. To let the site calculate prices instead, untick the box in **More > Printing Services**.
3. At pickup, press "Take ... and hand over". Stock, payment and receipt are recorded together.
4. **Sell at the counter** for counter sales. A barcode scanner works as a keyboard: click the search box and scan.
5. Close the register with the counted cash. The difference is saved.

## Who can do what

| | Owner | Manager | Employee |
| --- | --- | --- | --- |
| Shops seen | Both | Their own | Their own |
| Orders, POS, stock, register, expenses, reports | Yes | Yes | Only what the owner ticks |
| Products and promotions | Yes | If ticked | If ticked |
| Refunds, changing pickup shop, deleting files | Yes | Yes | No |
| Printing prices, team, shops, website, settings | Yes | No | No |

Turning off "Active" on a person ends their access immediately.

## Customer PDFs

Files are private. A staff download link lasts five minutes and is written to the audit log. The nightly job deletes files 30 days after an order ends (change this in Settings), and uploads never turned into an order after 24 hours.

## Backups

- **Database**: Supabase Pro keeps daily backups for 7 days. Every week, also save your own copy elsewhere:

  ```bash
  npx supabase db dump --linked -f roles.sql --role-only
  npx supabase db dump --linked -f schema.sql
  npx supabase db dump --linked -f data.sql --use-copy --data-only
  ```

  These files hold personal data. Encrypt them and limit who can open them.
- **Photos and PDFs** are not part of database backups. Keep the original product photos on a shop computer.
- **Code** is on GitHub. **Keys**: keep a copy in a password manager.

## If something breaks

| Problem | What to do |
| --- | --- |
| A new version misbehaves | Vercel > Deployments > previous version > Instant Rollback |
| Data damaged | Supabase > Database > Backups > Restore. Orders made after the backup are lost, so save a dump first |
| Whole project lost | New Supabase project, load `roles.sql`, `schema.sql`, `data.sql` in that order, update the keys in Vercel, redeploy |
| Messages not leaving | Notifications shows the reason on each line. Fix it, then "Send waiting messages" |
| A key was exposed | Create a new one at Supabase, Resend or Meta, replace it in Vercel, redeploy, delete the old one |
| Owner forgot the password | "Forgot password" on the login page |

Practise a restore once before opening.

## Security in short

Row Level Security on every table; prices, stock and roles checked in the database; guest orders need the reference and the phone number; attempts are limited; strict browser security headers; every sensitive action in the audit log.

## Changing the database

Add a new file in `supabase/migrations`, test with `npx supabase db reset` and `npm test`, run `npm run db:types`, then `npx supabase db push`. Never edit a file already sent to the live site.
