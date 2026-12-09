# Google Analytics: setup for the admin dashboard

The admin dashboard (`/admin`) shows leads and payments from Supabase straight away.
Visitors, pages, devices, cities, the funnel, Concept Lab activity and course interest
come from Google Analytics 4 (GA4). Two parts need setting up:

1. **The tag:** the website sends visits to GA4. Already done: the measurement ID
   `G-N14ZLNEVRQ` is built into `src/app/(site)/layout.tsx`. `NEXT_PUBLIC_GA_ID` overrides it,
   and `NEXT_PUBLIC_GA_ID=off` turns tracking off.
2. **The reader:** the admin dashboard reads the numbers back. Needs a service account.

Both are free.

## 1. Create the GA4 property (about 5 min)

1. Go to <https://analytics.google.com> and sign in with the academy's Google account.
2. **Admin → Create → Property.** Name it "Acumen Gate Academy", time zone **India**,
   currency **INR**.
3. Create a **Web** data stream for `https://acumengateacademy.com`.
   Leave "Enhanced measurement" on, since it counts page changes.
4. Copy the **Measurement ID** (looks like `G-XXXXXXXXXX`).
5. **Admin → Property details**: copy the **Property ID** (a number like `412345678`).

## 2. Create the service account (about 5 min)

1. Go to <https://console.cloud.google.com>, then create or pick a project.
2. **APIs & Services → Library**, search for **Google Analytics Data API**, and click **Enable**.
3. **IAM & Admin → Service accounts → Create service account.** Name it `dashboard-reader`.
   Skip the optional roles.
4. Open the new account. Under **Keys → Add key → Create new key → JSON**, a file downloads.
5. Back in GA4, go to **Admin → Property access management → + → Add users**. Paste the
   service account's email (from the JSON, `client_email`) and give it the role **Viewer**.

## 3. Add the environment variables

Add these in Hostinger (website → Environment variables), and in `.env.local` for local runs:

```
GA_PROPERTY_ID=412345678
GA_CLIENT_EMAIL=dashboard-reader@your-project.iam.gserviceaccount.com
GA_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"
```

`GA_PRIVATE_KEY` is the `private_key` value from the JSON file, pasted exactly as it is,
`\n` included. Keep the JSON file private and never commit it.

Redeploy after adding them.

## What gets tracked

Page views come from GA4 itself. The site also sends these events (see `src/lib/track.ts`):

| Event | When |
|---|---|
| `open_enquiry`, `open_demo`, `open_seminar`, `open_enroll` | a form or the demo panel opens |
| `lead_enquiry`, `lead_demo`, `lead_seminar`, `lead_lab` | a form is sent successfully |
| `enroll_submit` | the student goes on to the payment step |
| `click_whatsapp`, `click_call` | any WhatsApp or phone link is tapped |
| `lab_tour_done` | a Concept Lab guided tour is finished |
| `lab_pyq_attempt` | a GATE question under a lab is checked |

Nothing is tracked on `localhost` or in the admin area. Names and phone numbers are never
sent to Google.

## Good to know

- New numbers take a few hours to appear in GA4. The dashboard caches them for 10 minutes.
- Visitors with ad blockers aren't counted by GA, so the lead totals (from Supabase) are
  the exact ones, and the GA funnel undercounts slightly.
- If the dashboard shows "Couldn't load Google Analytics", it prints Google's reason. Usually
  the service account hasn't been added as a Viewer, or the Data API isn't enabled.
