# Google Analytics: setup for the admin dashboard

The admin dashboard (`/admin`) shows leads and payments from Supabase straight away.
Visitors, pages, devices, cities, the funnel, Concept Lab activity and course interest
come from Google Analytics 4 (GA4). Two parts need setting up:

1. **The tag:** the website sends visits to GA4. Already done: the measurement ID
   `G-N14ZLNEVRQ` is built into `src/app/(site)/layout.tsx`. `NEXT_PUBLIC_GA_ID` overrides it,
   and `NEXT_PUBLIC_GA_ID=off` turns tracking off.
2. **The reader:** the admin dashboard reads the numbers back with a read-only Google sign-in.

Both are free.

## 1. Create the GA4 property (about 5 min)

1. Go to <https://analytics.google.com> and sign in with the academy's Google account.
2. **Admin → Create → Property.** Name it "Acumen Gate Academy", time zone **India**,
   currency **INR**.
3. Create a **Web** data stream for `https://acumengateacademy.com`.
   Leave "Enhanced measurement" on, since it counts page changes.
4. Copy the **Measurement ID** (looks like `G-XXXXXXXXXX`).
5. **Admin → Property details**: copy the **Property ID** (a number like `412345678`).

## 2. Let the dashboard read GA (current setup, about 10 min)

GA refused to add a service account as a user on this property (it belongs to the
acumenhr.in Workspace: "This email doesn't match a Google Account"). So the dashboard
signs in as the property owner instead, with a read-only refresh token.

Google Cloud project: **acumen-gate-academy** (Google Analytics Data API enabled).

1. **Google Auth Platform → Get started.** App name "Acumen Dashboard", audience
   **Internal** (only acumenhr.in accounts, no Google review needed, and the token
   doesn't expire after 7 days the way "External / Testing" tokens do).
2. **Clients → Create client → Desktop app**, then download the JSON.
3. Run `node scripts/ga-connect.mjs path/to/client_secret_….json`, sign in as the GA
   owner (inquiries@acumenhr.in) and click **Allow**. This writes the values to `.env.local`.

## 3. Add the environment variables

Add these four in Hostinger (website → Environment variables), with the same values as
`.env.local`, then redeploy:

```
GA_PROPERTY_ID=568564961
GA_OAUTH_CLIENT_ID=…apps.googleusercontent.com
GA_OAUTH_CLIENT_SECRET=…
GA_REFRESH_TOKEN=…
```

Keep them secret and never commit them. To disconnect, remove access for "Acumen Dashboard"
at <https://myaccount.google.com/permissions>; then re-run step 3 to reconnect.

(The code also accepts a service account, `GA_CLIENT_EMAIL` + `GA_PRIVATE_KEY`, if GA ever
allows adding one as a Viewer.)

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
  the refresh token was revoked (re-run `scripts/ga-connect.mjs`) or the Data API was disabled.
