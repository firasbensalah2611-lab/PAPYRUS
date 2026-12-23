# Putting PAPYRUS online

Allow one or two hours, plus waiting time for WhatsApp approval. Steps 1 to 5 are enough to open.

## 1. Database (Supabase)

1. Create a **new** project at supabase.com. Choose a European region such as Paris or Frankfurt. Keep the database password safe.
2. On a computer with this code:

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

   This creates every table, rule, storage area, service and starting page. It does not send the test products.
3. In **Authentication > URL Configuration**, set the Site URL to your address (`https://your-domain`) and add `https://your-domain/**` to the redirect list.
4. In **Authentication > Emails**, copy the subject and content of the four files in `supabase/templates` (confirmation, recovery, invite, email change). The subjects are in `supabase/config.jsonc`. The links must keep `token_hash`.
5. In **Authentication > Sign In / Providers > Email**, keep "Confirm email" on and set the minimum password length to 8.

Supabase pauses free projects after about a week of low activity and gives daily backups only from the Pro plan. Use Pro for a real shop.

## 2. Email (Resend)

1. Create an account at resend.com, add your domain and copy the DNS records it shows to your domain provider.
2. Create an API key. It becomes `RESEND_API_KEY`. Set `EMAIL_FROM` to, for example, `PAPYRUS <commandes@your-domain>`.
3. In Supabase, **Authentication > Emails > SMTP Settings**, turn on custom SMTP: host `smtp.resend.com`, port `465`, user `resend`, password = the API key. Without this, students will not receive their confirmation email.

**Without a domain:** use a Gmail address instead. Create an app password at myaccount.google.com/apppasswords, set `GMAIL_USER` and `GMAIL_APP_PASSWORD` in Vercel, and in Supabase SMTP use host `smtp.gmail.com`, port `465`, the Gmail address as user and the app password. Gmail limits how many messages leave each day, so move to Resend as orders grow.

Until this is done, order messages wait as "Needs setup". The site never shows a message as sent when it was not.

## 3. Website (Vercel)

1. Import the GitHub repository at vercel.com.
2. Add every variable from `.env.example`. Create `APP_SECRET` and `CRON_SECRET` with `openssl rand -hex 32`, each different. Set `NEXT_PUBLIC_SITE_URL` to the final `https://` address.
3. Deploy. `vercel.json` already sets the Paris region and the nightly job.

Vercel's free plan is for non-commercial use, so a shop needs Pro. On Pro you can also retry failed messages more often by adding this to `crons` in `vercel.json`:

```json
{ "path": "/api/cron/notifications", "schedule": "*/10 * * * *" }
```

## 4. Domain and HTTPS

1. Buy the domain from any registrar. In Vercel, **Settings > Domains**, add it with and without `www`.
2. Copy the records Vercel shows to your registrar. HTTPS is created automatically once they are found.
3. Check that `NEXT_PUBLIC_SITE_URL` and the Supabase Site URL match the final address, then redeploy.

## 5. The owner

On a computer whose `.env.local` holds the **live** Supabase values and live site address:

```bash
npm run create-owner -- owner@your-domain "Full Name" fr
```

It prints a one-time link where the owner chooses a password. It refuses to run a second time. There is no public way to become staff and no default password. Remove the live values from that computer afterwards.

## 6. WhatsApp

Follow [WHATSAPP.md](WHATSAPP.md). Until then, "Send by hand" on each order opens WhatsApp with the message ready.

## Launch checklist

**More > Summary and figures** shows the first items and ticks them as you go.

- [ ] Both shops: address, phone, opening hours, map link, pickup instructions
- [ ] Contact email and phone in Settings
- [ ] University, years and subjects
- [ ] Which shop offers which printing service. You price each uploaded file yourself; rates per page are only needed if you switch on the online calculator in Printing Services
- [ ] First products with photos, costs and opening stock
- [ ] Terms and Privacy: replace every `[...]` in all three languages and have them checked by a professional
- [ ] Faculty logo: written agreement from the Faculty of Medicine of Sfax, or hide it in Website Content
- [ ] One account per employee, with only the permissions they need
- [ ] Test order as a guest and as a student, one PDF, one quotation, one counter sale, then refund or cancel them
- [ ] Confirmation email received on a real address
- [ ] Site address submitted to Google Search Console with `/sitemap.xml`
- [ ] First backup downloaded and kept somewhere else
