# Managing your website

A guide for the Acumen Gate Academy team. No technical knowledge needed.

Sign in at **yourdomain.com/admin** with the email and password you were given.

Everything on this page can be changed by you, whenever you like, without asking
a developer. Changes appear on the website straight away.

---

## Your daily job: leads

When you sign in you land on the **Dashboard**, which shows how many people are
waiting for a call.

There are **three separate lead lists**, on purpose:

| List | Who's in it |
|---|---|
| **General enquiries** | Anyone who filled in the "Enquire Now" form anywhere on the site |
| **Free demo registrations** | Students who booked a free demo class. Call each one to confirm the date and time of their demo |
| **Seminar leads** | Students who told us they attended one of your college seminars, and saw their college's offer |

Seminar leads and demo bookings are warmer — they have already met you, or
asked to see a class.

On every list you can:

- **Call** — tap the phone number to dial straight from your phone
- **Mark contacted** — so nobody gets called twice
- **Add a note** — record what happened on the call
- **Filter** — "Still to call" is usually the list you want
- **Search** — by name, phone or college
- **Download as spreadsheet** — opens in Excel

**Paid enrollments** is a third, separate list. These students have already paid,
so they need onboarding, not a sales call. Anyone whose payment didn't go through
also shows here, marked *Needs follow-up*, so you can call and help them finish.

---

## The most common changes

### Change the banner at the top of the site

**Banner, hero & contact details** → *Announcement banner*.

Change the message, change what the link opens, or switch the whole strip off.
Use it for anything: a scholarship test, an admission deadline, a new batch.

### Change a batch date, fee or faculty

**Batches, dates & fees** → pick *Classroom* or *Online* → **Edit** on a batch.

Batches appear on each branch's course page under *Batches & fees*. A branch can
have **more than one batch** of each type — for example a weekday and a weekend
batch. Use **+ Add a batch** under the branch; a new batch starts hidden, so fill
in its name, dates, timings and fee, then tick *Show this batch on the website*.
**Delete batch** removes one (past payments keep their records).

⚠️ The fee here is **what students are actually charged online**, and it
**already includes 18% GST**. Enter the full amount the student pays (for
example 15000), not the amount before GST. The invoice works out the GST part
on its own. Please double-check it before saving.

Each batch can have its own demo video — paste the whole YouTube address and
we'll pick out what we need.

### Edit a course page

**Course pages** → **Edit** on a course. You can change the name, the one-line
pitch, the overview, the highlights and "who should join" (one per line), the
card photo, and what Google shows. The **Branch** decides which batches appear on
the page.

The syllabus is in **Course syllabus**, grouped by course: one row per subject,
with its topics (one per line) and typical marks. It follows the official GATE
2027 syllabus; the marks are our own estimates, so adjust them freely.

Each GATE course page has a **Download official syllabus** button. Its link is
the **Official syllabus PDF link** field in **Course pages** - paste the new
link each year when the organising IIT publishes the next syllabus.

The **GPSC course page** is different. As well as the usual overview, syllabus
and batches, it explains what GPSC is, the Class 1, 2 and 3 posts (with pay
levels), eligibility, the exam patterns (GES Civil, AE/DyEE and the general
Class 1-2 exam) and how our GPSC classes run, with links to the official GPSC
syllabus PDFs. Its syllabus rows, tagline and overview are edited in admin as
usual. The reference sections are fixed text in `src/lib/gpsc.ts`: ask your
developer to update that file when GPSC changes a pattern or publishes new
syllabus PDFs.

### The free demo class

Every "Free Demo" button opens the same side panel. In **Banner, hero, demo &
contact** you can change the panel's heading and text, switch the gentle
reminder (a small card; once closed, it stays away for 5 minutes) on or off, and
set how many seconds before it appears. The **GATE exam countdown** is set there too — update
the exam name and date once the official dates are announced each year.

The time slots in the demo form are in **Form dropdown choices** →
*Preferred time (free demo form)*.

### Add a question to the FAQ

**FAQ page** → **+ Add a question**, and choose its category. *About Acumen*
questions also show on the About page; *Courses*, *Fees* and *Free demo*
questions also show on the course pages.

### Add this year's results

The Results page builds itself from **Results page** in admin: the podium,
the rank ladder, the milestone tiles and the wall of champions all come from
those entries. For each student add their name, **AIR** (two ranks for two
papers, e.g. `52 & 425`; leave blank if they qualified without a rank to
share), branch if you like, and their success post as the photo - the page
cuts the face out of the circle on the post automatically. For an ordinary
photo instead, untick **This photo is an Acumen success post**.

A yellow **⚠ flag** on a student is a note for the team only (never shown on
the website) - for example a possible duplicate from a bulk import. Check it,
then tick **Checked - remove the flag** and save. Hidden students show a
**Hidden** tag; tick *Show this student on the website* to publish them.

1. **+ Add a year** — e.g. "GATE 2027". You can add years forever.
2. Click the year, then **+ Add a student** for each result.

Each year has its own **Show on the website** switch. Keep just the current year
showing day to day, then switch every year on when you want to show your full
track record at a seminar or to a parent.

### Post a recruitment update

**News & Updates** → *+ Add a post*.

A title, a one-line summary, the post itself, and publish. Keep it quick — a page
of stale news is worse than no news page, so it's better to post short and often.

Tip: when a big notification drops (ONGC, BHEL, CPCB), posting the same day is
what gets you found, because that's when students are searching.

### News & Updates and important dates

Each post in **News & Updates** has a **Category** (GATE Exam, PSU & Jobs,
Industry & Tech, Results, Acumen News), which decides its section on the page:
Jobs, GATE exam, Industry & Tech or Acumen news (Results and Acumen News). It
can have a **Cover image** (GATE exam posts show as
notebook papers without a picture; Acumen news without a cover gets a real
classroom photo), and **Feature this
post** - the newest featured post is the red "Top story" below the jobs. Tick **Show
'download the syllabus' buttons** on a post to end it with one button per GATE
course, each opening that course's syllabus and official PDF.

**Putting a job on the job board:** choose the category *PSU & Jobs* and the
**Job** boxes appear: company name, number of posts, last date to apply,
branches, qualification, whether a GATE score is needed, and work experience.
Filling in the company name puts the post on the board; leave it blank for an
ordinary article. Copy the details from the official notice, because students
use them to see which jobs fit them. After the last date, the job moves to the
closed list on its own. With no last date, it shows "Check notice" and closes after 45 days.

**Writing a post:** *The post* box works like Word or Google Docs. The toolbar
has a text style menu (Heading, Subheading, Normal text), **B**old, *I*talic,
Underline, Strikethrough, small text (for fine print), bullet and numbered
lists, indent and outdent, quote, link and divider line, plus Undo and Redo.
The usual shortcuts work too: Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Z, and Tab /
Shift+Tab to indent (inside a list, Tab makes a sub-point). Text pasted from
Word or a website keeps its bold, lists and headings, and loses anything the
site can't show, so it always matches the site's own fonts.

**How an article looks:** each *Heading* gets a red marker line, and a post with
three or more headings gets an "In this article" list that jumps to them. A
bulleted list where every point starts with a bold label and a colon (**Total
vacancies:** 25) is set out as a neat table of details. A job post shows its
Job boxes on a notice pinned at the top, with the days left to apply.

**Photos inside a post:** click where the photo should go and press **Image**
(you can pick several at once), or drag or paste a photo straight into the
post. Each photo has a **Caption** box and a **Remove** button right under it.
On the website, visitors can tap a photo to view it full screen.

**Important dates** are the stars at the top of the News page: up to four of
the next dates, in order, each with the days left. The next *GATE* date with
"exam" in its name is always one of them, underlined in red. Add a date, and
tick *officially confirmed* once the official body announces it (until then it
says "expected"). Dates that have passed disappear on their own.

### The Concept Lab

The Concept Lab (/lab, "Concept Lab" in the top bar) holds interactive
simulators for GATE topics. Each simulator is built by your developer, but in
**Concept Lab** in the admin menu you can change the title, one-line hook and
introduction students read, show a "New" badge, hide a lab, and set the order
on the Concept Lab page. Labs still being built show on the page as "Coming
next" until they are finished.

### Upload result photos and newspaper clippings

**Result & press images**.

Mark each one as a *Student result* or a *Newspaper clipping*, and choose where
it shows — the scrolling strip on the homepage, "In the News" on the About page,
or both.

Please fill in the **photo description**. It's what Google reads, and what a
blind visitor's screen reader says.

### Change a college's seminar offer

**Seminar offers by college**.

Each college has its own offer. Whatever you write is exactly what a student from
that college sees after they submit the seminar form.

### Add a new option to a form dropdown

**Form dropdown choices**.

If you open a new centre or start tracking a new referral source, add it here and
it appears in the form immediately.

---

## Two things to be careful about

### The big number

The homepage says **"10,000+ GATE Success Stories and Counting."** That is the
only headline number used anywhere on the site, deliberately.

Please don't add a different total somewhere else. If one page says 10,000
success stories and another says a smaller number of students trained, both
Google and parents notice, and it costs you credibility.

### How the About page and FAQ are written

They're written as plain, checkable facts rather than marketing language. That's
deliberate: it's what lets ChatGPT, Google's AI answers and Perplexity quote you
accurately when someone asks "which GATE coaching in Vadodara should I join?"

If you edit them, keep that style. "Faculty from IITs, PSUs and government
service, coaching in Vadodara since 2014" works. "The best coaching with amazing
results" does not.

---

## Everything you can change

| Section | What it controls |
|---|---|
| Banner, hero, demo & contact | The banner, the homepage headline, the free demo panel and reminder, the GATE countdown, phone, email, logo, social links |
| Result & press images | The homepage scrolling strip and "In the News" |
| Our Courses cards (homepage) | The three cards on the homepage |
| Course pages | Each course's page, and the courses menu |
| Course syllabus | The syllabus on each course page |
| Why Choose Acumen cards | The six reasons on the homepage |
| Success stories | Student stories on the homepage and Results page |
| Mentors | Faculty photos and bios |
| Batches, dates & fees | The batches and fees on every course page |
| What every batch includes | The nine-point checklist |
| About Us text | The three main paragraphs on the About page |
| Ecosystem cards | Acumen Gate Academy / Acumen 360 / Etude 360 |
| Our centers | Vadodara and Vidyanagar |
| FAQ page | Every question on the FAQ page (and the About page's ten) |
| Results page | Years and student results |
| News & Updates | Your posts |
| Seminar offers by college | The colleges and their offers |
| Form dropdown choices | The options in every form, including demo time slots |
| Free demo registrations | Everyone who booked a free demo class |
| Page titles for Google | What Google shows in search results |
| Privacy Policy & Terms | Both legal pages |

---

## If something looks wrong

- **A photo isn't showing** — open that section and check an image is uploaded.
  Empty slots show a grey box rather than a broken image.
- **A change didn't appear** — hard-refresh the page (Ctrl+Shift+R, or Cmd+Shift+R
  on a Mac).
- **You can't sign in** — your developer can reset the password in Supabase.
- **Something you deleted is gone** — deletions can't be undone. Use the
  **Show on the website** switch instead of deleting when you only want to hide
  something for a while.
