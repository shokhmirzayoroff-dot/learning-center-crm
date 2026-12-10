# Learning Center CRM

A simple CRM for learning centers: users and roles, groups with schedules,
students, attendance, homework, grades and monthly payments.

**Stack:** Next.js (App Router) · Tailwind CSS · SQLite (`better-sqlite3`) · `bcryptjs`.
No ORM: plain SQL.

## Features

- Five roles: super admin, admin, teacher, student, parent (username + password).
- Users and groups management, weekly schedules, students in many groups.
- Teacher workspace: attendance, homework, grades (0–100).
- Monthly payments (paid / debt, amount, method), dashboards and debtors.
- Super admin monthly report and in-app notifications; students are
  notified when a payment is received.
- Student dashboard: groups, schedule, attendance, homework, grades, payments.
- Profiles with photos. Uzbek (default), English and Russian. Light and dark theme.
- Installable app (PWA) on Android, iOS and desktop, plus native Android / iOS
  apps (Capacitor) for Google Play and the App Store.
- Animated start screen and phone-first login screen.

## Requirements

- Node.js 22.9 or newer (`node -v`)
- npm (comes with Node.js)

> **On Windows?** See [Run on Windows (step by step)](#run-on-windows-step-by-step) first.

## 1. Install

```bash
git clone https://github.com/shokhmirzayoroff-dot/learning-center-crm.git
cd learning-center-crm
npm install
```

## 2. Configure `.env.local`

```bash
cp .env.example .env.local
```

Open `.env.local` and set at least:

```ini
SUPER_ADMIN_USERNAME=owner
SUPER_ADMIN_PASSWORD=<a long random password>
SUPER_ADMIN_FULL_NAME=Your Name
```

Use a **strong** password: 12+ characters, not a word, not used anywhere
else. To generate one:

```bash
node -e "console.log(require('crypto').randomBytes(18).toString('base64url'))"
```

The super admin is created only on the **first** start, when no super admin
exists yet (the password is stored as a bcrypt hash). Changing these values
later does not change the existing account; change the password on the
Profile page instead. Never use the example password `change-me-now` on a
real server, and never commit `.env.local` (it is in `.gitignore`).

All variables:

| Variable                | Required | Description                                                |
| ----------------------- | -------- | ---------------------------------------------------------- |
| `DATABASE_PATH`         | no       | SQLite file path. Default: `data/crm.db`                   |
| `SUPER_ADMIN_USERNAME`  | first run | Username of the first super admin                         |
| `SUPER_ADMIN_PASSWORD`  | first run | Password of the first super admin (at least 8 characters) |
| `SUPER_ADMIN_FULL_NAME` | no       | Display name. Default: `Super Admin`                       |
| `UPLOADS_DIR`           | no       | Folder for uploaded files. Default: `data/uploads`         |
| `BACKUP_DIR`            | no       | Folder for daily database backups. Default: `backups` next to the database file (`data/backups`) |
| `BACKUP_S3_*`           | no       | Cloud copy of each daily backup (S3-compatible storage). Off when not set; see [Backups](#backups) |
| `APP_TIMEZONE`          | no       | Time zone for "today" and the current month. Default: `Asia/Tashkent` |
| `APP_SERVER_URL`        | phone apps | Hosted site address the Android / iOS app opens, e.g. `https://crm.example.uz` |
| `SESSION_COOKIE_SECURE` | no       | `true`/`false`. Default: `true` only when `NODE_ENV=production`. Set `false` if you run `npm start` over plain `http://` (not localhost). |

## 3. Run locally

```bash
npm run dev        # http://localhost:3000
```

The database (`data/crm.db`) and all migrations are applied automatically
on start. `npm run db:init` does the same without starting the server.
Log in with the super admin from `.env.local`, then create admins,
teachers, students and groups.

## 4. Production

```bash
npm run build
npm start          # port 3000; use PORT=8080 npm start for another port
```

- Run it behind HTTPS (for example nginx or Caddy as a reverse proxy).
  Secure cookies and the installable app need HTTPS.
- Keep the process running with a service manager (systemd, pm2 or Docker).
- Back up the `data/` folder (database and photos) regularly. A safe copy
  while running: `sqlite3 data/crm.db ".backup data/backup.db"`.
- After `git pull`, run `npm install && npm run build` and restart.
  New migrations are applied on start.

## Hosting on Railway (Docker)

The repo has a `Dockerfile` and `railway.json`, so Railway builds and starts the
app by itself. Everything that must survive a redeploy (database, photos,
receipts, homework files, backups) is in `/app/data`, so that folder must be a
**volume**.

1. Create an account at railway.com (the Hobby plan is $5 a month and includes
   $5 of usage; this app usually fits in it). Connect your GitHub account.
2. **New Project → Deploy from GitHub repo →** `learning-center-crm`.
   Railway finds the `Dockerfile` and starts the first build.
3. In the service: **Variables →** add
   - `SUPER_ADMIN_USERNAME` = your login (e.g. `superadmin`)
   - `SUPER_ADMIN_PASSWORD` = a strong password (at least 8 characters)
   - optional: `PAYMENT_DUE_DAY`, `BACKUP_S3_*` (cloud copy of backups, see
     "Backups"), `VAPID_SUBJECT=mailto:you@example.com`.
   `DATABASE_PATH`, `UPLOADS_DIR`, `BACKUP_DIR` and `APP_TIMEZONE` are already
   set in the Dockerfile. `PORT` is set by Railway.
4. **Add a volume:** press `Ctrl/⌘ K` (or right-click the project canvas) →
   create a volume → choose this service → mount path **`/app/data`**.
   (Without it, all data is lost on every deploy.)
5. **Settings → Networking → Generate Domain.** You get an
   `https://<name>.up.railway.app` address with HTTPS (needed for phone push
   and installing the app). A custom domain such as `crm.your-center.uz` can be
   added on the same screen (a CNAME record at your domain seller).
6. Open the address, sign in as the super admin and change the password in
   Profile → Security.
7. Demo data for an exhibition (wipes everything except the super admin):
   `railway ssh` (Railway CLI) → `npm run demo -- --force`.

Notes:
- Keep **one** instance (SQLite is a single file; Railway volumes don't allow replicas).
- Every push to `main` redeploys (a few seconds offline). Migrations run on start.
- For the phone apps, set `APP_SERVER_URL` to the new address on your computer
  and run `npm run app:android` / `npm run app:ios` again.
- Railway also has volume backups; the daily app backup plus `BACKUP_S3_*`
  keeps a copy outside Railway too.
- Other hosts: any Docker host works the same way: `docker build -t lc-crm .`
  then `docker run -p 3000:3000 -v lc-data:/app/data -e SUPER_ADMIN_USERNAME=… -e SUPER_ADMIN_PASSWORD=… lc-crm`,
  behind an HTTPS proxy (Caddy or nginx).

## Run on Windows (step by step)

1. **Install Node.js with the installer, not the zip.** Download the
   **LTS** `.msi` from <https://nodejs.org> (Windows Installer, 64-bit) and
   click *Next* through it. The installer adds `node` and `npm` to `PATH`
   for you. (The `.zip` version does not, which causes
   `'node' is not recognized` / `'npm' is not recognized` errors.)
   If you already unpacked a zip, delete that folder to avoid two versions.
2. **Close every terminal and open a new one** (PowerShell or *Command
   Prompt*), so it sees the new `PATH`. Check:
   ```powershell
   node -v    # v22.x or newer
   npm -v
   ```
3. **Get the code.** Either install Git from <https://git-scm.com> and run
   `git clone https://github.com/shokhmirzayoroff-dot/learning-center-crm.git`,
   or on GitHub click *Code → Download ZIP* and unpack it. Then go into the folder:
   ```powershell
   cd C:\path\to\learning-center-crm
   ```
4. **Install packages:** `npm install`
   (if it fails while building `better-sqlite3`, check `node -v` is 22.9 or
   newer and run it again; old Node versions are the usual cause).
5. **Create `.env.local`:**
   ```powershell
   copy .env.example .env.local
   notepad .env.local
   ```
   Set `SUPER_ADMIN_USERNAME` and `SUPER_ADMIN_PASSWORD`, save, close.
6. **Start:** `npm run dev`, then open <http://localhost:3000> and log in
   with the username and password from `.env.local`.
   Stop the server with `Ctrl + C`.

Common problems:

| Problem | Fix |
| ------- | --- |
| `'npm' is not recognized` | Node is not on `PATH`: install the `.msi` (step 1) and open a **new** terminal. |
| PowerShell: `running scripts is disabled on this system` | Run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, or use *Command Prompt* (`cmd`) instead. |
| `Port 3000 is already in use` | Another server is running: close that terminal, or start on another port with `npm run dev -- -p 3001`. |
| Login says wrong password after editing `.env.local` | The super admin is created only once. Delete the `data` folder (this deletes all data) and start again. |
| On a phone (same Wi-Fi), every button reloads the page and jumps to the top | Open the computer's `192.168.x.x` / `10.x.x.x` address, not a name. Other addresses must be added to `allowedDevOrigins` in `next.config.mjs` (then restart `npm run dev`). |

## Install as an app (PWA)

On the deployed HTTPS site (or `http://localhost` with `npm start`):

- **Android (Chrome):** menu → *Install app*, or the button on the Profile page.
- **iPhone / iPad (Safari):** Share → *Add to Home Screen*. In a normal Safari
  tab, Safari's own address bar grows and shrinks while scrolling and moves the
  bottom tab bar with it; opened from the home screen, there is no Safari bar and
  the tab bar stays still.
- **Desktop (Chrome / Edge):** the install icon in the address bar, or the Profile page button.

The app opens in its own window. Files: `src/app/manifest.js`
(`/manifest.webmanifest`), icons in `public/icons/` (made by
`node scripts/make-icons.cjs`), service worker `public/sw.js` (registered in
production only). The service worker caches only static files, never
private pages, and shows `public/offline.html` without internet. It already
handles `push` events, so web push can be added later in `notify()`
(`src/lib/notifications.js`).

## Phone apps (Android / iOS)

The same website also ships as a real app for Google Play and the App
Store, made with [Capacitor](https://capacitorjs.com). The app is a thin
native shell that opens your **hosted** site, so:

- one codebase; every update to the server reaches all phones at once
  (no store update needed);
- the app needs a server on the internet with HTTPS first (see
  [4. Production](#4-production)). Put its address in `.env.local`:
  ```ini
  APP_SERVER_URL=https://crm.example.uz
  ```
  For a quick test on your own phone, use your computer's local address on
  the same Wi-Fi, e.g. `APP_SERVER_URL=http://192.168.1.10:3000` (the *Network* address
  `npm run dev` prints; set `SESSION_COOKIE_SECURE=false`).

**Android** (Windows, macOS or Linux): install
[Android Studio](https://developer.android.com/studio), then

```bash
npm run app:android
```

This writes `capacitor.config.json`, creates the `android/` project the
first time, syncs it and opens Android Studio. Press **Run ▶** to start it
on a phone (USB debugging) or emulator. For Google Play: *Build → Generate
Signed App Bundle* → upload the `.aab` in the Play Console.

**iOS** (needs a Mac with Xcode and an Apple Developer account):

```bash
npm run app:ios
```

Opens Xcode: choose your team under *Signing*, press **Run ▶**, then
*Product → Archive* to upload to App Store Connect.

Notes:

- `android/`, `ios/` and `capacitor.config.json` are generated on your
  computer (they are in `.gitignore`). Run the command again after changing
  `APP_SERVER_URL` or the brand.
- Without internet the app shows `mobile/www/index.html`.
- **App icon:** `mobile/icon-only.png` (made by `node scripts/make-icons.cjs`).
  Set it in Android Studio (*New → Image Asset*) and Xcode (*AppIcon*), or
  run `npx @capacitor/assets generate --assetPath mobile` once.
- Apple may reject apps that only show a website; the app already looks
  and works like a native app (own start screen, login, offline screen),
  but adding phone features such as push notifications later makes
  approval easier.

## Brand (logo text, app name)

Everything is in **`src/config/brand.js`**:

```js
mark: "LC",              // logo text: header, splash, login, icons
appName: "LC",           // name under the phone icon
fullName: "LC Learning Center",
appId: "uz.lc.crm",      // store id: never change after publishing
splashColor: "#4f46e5",
```

After changing it run `node scripts/make-icons.cjs` (redraws icons) and,
for the phone apps, `npm run app:android` / `npm run app:ios` again. The
long app name shown inside the app is `appName` in `src/i18n/{uz,en,ru}.js`.

## Home screens

Every role opens on a phone-app style home screen (`src/components/home.js`
holds the building blocks: hero card, quick-action tiles, card rows, activity
feed grouped by day):

- **Student** (`/student`): card with this month's amount to pay, due date and
  progress (groups paid), attendance and average grade; quick actions; today's
  lessons; group cards; latest homework; history (payments, grades, lessons).
  Full lists are separate pages: `/student/schedule`, `/student/attendance`,
  `/student/homeworks`, `/student/grades` (average per group) and
  `/student/payments` (this month per group + history). The phone tab bar links
  to schedule, grades and payments.
- **Admin / super admin** (`src/components/staff-home.js`): collected money for
  the month with ‹ › month switch and progress (debt and pending), quick actions
  (new user, new group, payments, debtors, reports), key numbers, an income
  chart of the last 6 months (`src/components/income-chart.js`, plain CSS bars;
  tap a bar to open that month), debtors, latest payments.
- **Teacher** (`/teacher`): today's lessons (tap to open attendance; each shows
  "marked / not marked"), quick actions (attendance, give homework, grade, my
  groups, search) for the group of today's next lesson, numbers (students,
  groups, lessons a week, attendance of the last 30 days) and group cards.
- **First steps** (`src/components/setup-steps.js`): while the center is empty,
  admin homes show a 3-step card: add a teacher, open a group, add students.
  It disappears once all three are done.

On phones the header becomes a compact top bar (avatar + name → profile,
bell) and a floating bottom tab bar (`src/components/bottom-nav.js`). Wide
screens keep the header menu. Language and light/dark mode are switched only
on the login page and, once signed in, in Profile → Settings.

## Payment due date

Each month's fee is paid on days 1–5 of the month, the same for every
student (`PAYMENT_DUE_DAY` in `.env.local`, 1–28, default 5). A group member with no payment record is **pending** until that day
and **debt** after it. Pending is shown separately on the payments page
(filter + total), on the admin home and to the student; debtors lists and
reports count only real debt. A record marked "debt" by an admin stays debt.

### Partial payments

On the payments page, enter the amount paid so far and press **Partly**
(*Qisman*). The record is saved as `partial`: the amount is what was received,
the rest of the group fee is still owed. That rest counts as pending until the
due date and as debt after it (debt filter, debtors lists, reports, home
card), and the student keeps getting reminders for the rest. The student
sees "paid X · left Y" and gets a notice with both amounts. When the student
pays the rest, enter the full fee and press **Mark paid** (a partial amount that
reaches the fee is saved as paid automatically). Excel has *fee*, *paid* and
*left* columns.

## Payment reminders

The app reminds students itself; no SMS or Telegram is needed. Every day from
the 1st, each active student with an unpaid month (this month or last month)
gets a notice in the bell for each unpaid group:

- days 1–5: "pay by the 5th";
- from the 6th: "payment overdue".

The notice is refreshed once a day (shown as new again) instead of piling up,
and it disappears when an admin marks the month paid. The server checks every
hour from 09:00 local time (`src/lib/reminders.js`, started in
`src/instrumentation.js`). `npm run reminders` sends them by hand, e.g. from a
cron job. Each reminder is also sent to the phone screen (see below).

## Phone notifications (Web Push)

Every notice (payment reminder, payment received, monthly report) is also sent
as a push message to the devices where the user allowed notifications, in the
language they used when allowing it. It appears on the lock screen even when
the app is closed; tapping it opens the right page.

- Students and the super admin turn it on in **Profile → Settings → App and
  notifications** (with a "Send a test" button), or from the invitation card on
  their home screen.
- Android (Chrome, Samsung Internet, Firefox) and computers: works in the
  browser or the installed app.
- iPhone / iPad: only after **Share → Add to Home Screen** (iOS 16.4+), then
  open the app from the home screen and turn notifications on there.
- Needs HTTPS (any real hosting); `localhost` works for testing on a computer.
- Keys: created automatically on first start and kept in the database
  (`app_settings`). To set your own: `npx web-push generate-vapid-keys`, then
  `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT=mailto:you@…` in
  `.env.local`. Never change the keys later, or every device must allow
  notifications again.
- Code: `src/lib/push.js` (sending, `web-push` library), `public/sw.js` (shows
  the message), `src/components/push-toggle.js` (on/off button).
- The Google Play / App Store builds (Capacitor) open the site in a WebView,
  where Web Push does not work; those would need Firebase push later. Until
  then, install the app from the browser (PWA) to get notifications.

## Excel export

- Payments page → **Excel**: the list with the current filters (month, group,
  status, method, search) as `payments-YYYY-MM.xlsx`.
- Monthly report (super admin) → **Excel**: `report-YYYY-MM.xlsx` with sheets
  for the summary, income, debtors and joined/left students.

The files are written by `src/lib/xlsx.js` (a small built-in writer, no library).

## Excel import of users

`/admin/users/import` ("Import from Excel" on the users page) adds many students or teachers
from an `.xlsx` or `.csv` file (up to 500 rows; read by `src/lib/xlsx-read.js`, no libraries).
Download the sample file there. Columns: `full_name`, `username` (required), `password`
(empty = the app makes one and shows it once), `role` (student / teacher), `group` (exact group
name, students only), `address` (required for students and teachers), `father_phone`,
`mother_phone` (father's phone required for students), `phone`, `birth_date`.
Uzbek and Russian column names also work. Every row is checked first; if any row is wrong,
nothing is added and the errors are listed by row number.

## Activity log

Staff and teacher changes are written to `audit_log` by `audit()` (`src/lib/audit.js`): user
changes, imports, staff/teacher sign-ins, groups, students in groups, discounts, payments,
refunds, online payment decisions, attendance, homework, grades, points, leads, announcements,
rewards and backups. The super admin reads it at `/super-admin/audit` (Profile → Activity log)
with filters by person, area, dates and text.

## Points, rewards, rating and certificates

- **Points** are counted from the records (`src/lib/points.js`, `POINT_RULES`): present 2, late 1,
  grade 90+/75+/60+ = 10/5/2, a month paid in full by the due day = 20, plus extra points
  (−100..100 with a reason) that teachers give on the group's **Rating** tab. A changed mark or
  grade changes the points too.
- **Rewards shop:** staff add rewards (cost, optional stock) at `/admin/rewards`. A student asks
  for one on `/student/rewards`; the points are kept aside and staff get a notice. "Handed over"
  finishes it, "Reject" (with a reason) gives the points and the item back. The student is notified.
- **Rating:** `/student/rating` shows the month's points in each of the student's groups and the
  center's top 20; teachers see their group's rating.
- **Certificate:** `/print/certificate/[groupId]/[studentId]` is a printable A4 landscape
  certificate (attendance, average grade, teacher, period). Staff open it from the student card,
  teachers from the rating tab; students see it under "My certificates" after they graduate.

## Teaching reports

`/admin/insights` (admins and super admin; "Reports" in the menu for admins, a "Teaching reports"
tab next to the money report for the super admin) has three tabs:

- **Attendance:** center attendance for the month, every group's attendance (lowest first,
  under 70% marked red) and the students who missed 2+ lessons.
- **Teachers:** per teacher: groups / students, lessons, attendance, average grade, homeworks
  given and students who left in the month.
- **Risk of leaving:** students with warning signs in the last 30 days: attendance under 70%,
  missed the last 2 lessons, average grade under 60, or unpaid debt (this or last month).
  2+ signs = high risk (shown by default). Each card opens the student card.

## Lesson topics, homework files and deadlines

- **Lesson topic:** on the attendance page the teacher can write the lesson's topic and a short note.
  They are saved with the attendance (table `lessons`) and shown in "Recent lessons" and on the
  student's attendance page.
- **Homework file:** a homework can have one file (PDF, picture, Word, Excel or PowerPoint, up to 5 MB).
  Files are stored in `UPLOADS_DIR/homeworks` and served by `/homework-file/[id]` only to staff,
  the group's teacher and the group's students. The edit page can replace or remove the file.
- **New homework notice:** every student of the group gets a notice (and a phone push message).
- **Deadlines:** homework shows "n days left" (3 days or less), "due today" or "overdue".
  A graded homework shows only its date.

## Group details, transfers and timetable

- Group form: **room**, **max students** (capacity), **course start / end**
  dates. A full group refuses new students (admin, teacher, lead conversion);
  the list shows "12 / 25", "Full" and "Finished" badges.
- **Move** a student to another group from the group page (logged as
  `transfer_out` / `transfer_in`, so reports don't count it as leaving or
  joining; the discount does not move). Payments already made stay with the
  old group.
- Adding a lesson time when the group's teacher or room is already busy at an
  overlapping time shows the clash and needs "Add even if busy" ticked; each
  lesson in the schedule card lists its clashes.
- **Timetable** (`/admin/schedule`, button on the Groups page): every lesson of
  the week by day, filter by teacher or room, clashes in red, today
  highlighted. Groups whose end date has passed are left out.
- Migration 013; code in `src/lib/groups.js`.

## Discounts, receipts and refunds

- **Discount**: on a group's page each student has a "Discount" field (UZS off
  the monthly fee, `group_students.discount`). The student's fee becomes
  `group fee − discount` everywhere: payments page default, pending/debt
  amounts, reminders, partial payments, online payments and student pages.
- **Receipt**: payments page → a paid row → "Receipt, refund" → **Receipt**
  opens `/print/receipt/[paymentId]`, a printable page (browser print or "Save
  as PDF"). Students open their own from Payments → History. Always printed in
  light colours.
- **Refund**: in the same place, amount + reason. The payment record stays;
  income (dashboard, payments page, chart, monthly report, Excel) is counted
  after refunds, and the report lists them. Table `refunds` (migration 012),
  code `src/lib/refunds.js`.

## Online payments sent by students

There is no payment gateway: the student pays outside the app (card, bank
transfer, Click, Payme) and reports it.

- Student → Payments → **I paid online** (`/student/payments#pay`, also the
  home card button when money is owed): group, month, amount, method, receipt
  picture (optional, JPG/PNG/WEBP up to 2 MB, saved in `UPLOADS_DIR/receipts`)
  and a note. One pending report per group and month.
- Every active admin and super admin gets a notice (bell + phone push), and the
  home screen shows "N online payments to check".
- Staff → Payments → **Online payments** (`/admin/payments/claims`): the
  receipt picture, what is already recorded for that month, then **Confirm**
  or **Reject** (with a reason). Confirm adds the amount to the month: paid when
  it reaches the fee, partly paid otherwise; the student gets the usual
  "payment received" notice. Reject sends the reason to the student.
- Receipts are served by `/receipt/[id]` to staff and the student who sent it.
- Admins now have the notification bell too (it was super admin only).
- Code: `src/lib/claims.js`, `src/lib/payment-record.js` (shared by the payments
  page and Confirm). Table `payment_claims` (migration 011).

## Leads (new clients)

Admin → **Leads** (`/admin/leads`, also a quick action on the home screen):
people who called or came in, before they become students.

- Status: new → contacted → trial lesson → became a student, or not interested.
  Tabs with counts, search by name / phone / course, tap the phone icon to call.
- Each lead: course they want, where they heard about the center, trial
  lesson date and group, note.
- **Create student** on the lead page makes a student account with the lead's
  name and phone (admin picks login and password), adds them to the chosen
  group (or the lead's trial group) and marks the lead "became a student".
- Code: `src/lib/leads.js`, `src/app/(app)/admin/leads/`. Table `leads`
  (migration 010).

## Student card

The admin's page for a student (`/admin/users/[id]`) starts with a card:
number of groups, attendance %, average grade, money owed this month, phone
numbers (student, father, mother; tap to call), groups with this month's
payment, last payments, last lessons and last grades
(`src/components/student-card.js`).

## Banners, events and free lessons

- **Banners** (`/admin/promos`, Admin → Promos): a sliding row at the top of the
  student home (and the parent home). Types: *LC news* (ad), *New group* (shows
  the group's teacher, days, start date and fee, with an **I'm interested**
  button that creates a lead, source "app") and *Special offer*. Each banner has
  a colour theme, a decoration icon or an optional picture (JPG/PNG/WEBP, 2 MB,
  stored in `UPLOADS_DIR/promos`, served by `/promo-image/<file>`), an optional
  button link (an app path or `https://`), show-from/until dates and an order.
- **Events and free lessons** (`/admin/events`): shown as cards under
  "Events and free lessons" on the home screen, with date, time, place and seats.
  Students tap **I'm going** (tap again to cancel); staff see the list of who
  signed up on the event page. Events marked "Show on the website" also appear on
  the public site, where a visitor signs up with name and phone and becomes a
  lead (a free lesson books a trial).
- Code: `src/lib/promos.js`, `src/components/promo-banner.js`,
  `promo-carousel.js` (auto-slides every 6 s, pauses on touch, off with reduced
  motion), `events-row.js`, `home-promos.js`. Tables: migration
  `018_promos_events.sql`.

## Parent accounts

- A parent sees the student pages (`/student/...`) for their children: schedule,
  attendance, homework, grades, payments and receipts, rating, points and
  certificates, plus the same notices and phone messages as the child (starting
  with the child's name). They can also send an online payment for a child.
  They can't ask for rewards (the child does that).
- Link = phone number: a parent sees every active student whose father's or
  mother's phone has the same last 9 digits as the parent's phone
  (`phone_key()`, `src/lib/parents.js`). No extra table; fixing a phone fixes the link.
- When a student is saved with a father's phone (form, profile, Excel import,
  lead), a parent account is created automatically (username `p` + 9 digits)
  with a password nobody knows. On the student's admin page, "Ota-ona kabineti"
  → "Yangi parol berish" shows a one-time password to hand to the parent.
  Admins can also create a parent by hand (phone required), e.g. for a mother.
- Several children: a row of names on top of the pages switches between them
  (cookie `child`).
- Demo: `parent1` / `demo12345` has two children (student0001, student0002).

## Notes (`/notes`)

Every signed-in user (all roles) has private notes, like the notes app on a phone.
Nobody else can open them, staff included.

- **Folders:** "All notes", your own folders, and "Recently deleted". Create a folder with the
  folder button; rename or delete it from the "…" menu inside it. Deleting a folder moves its
  notes to "Recently deleted".
- **List:** pinned notes first, then grouped by date (today, yesterday, previous 7 / 30 days,
  months). Each row shows the title (first line), the next line as a preview, and the time.
  Search box on every list; "Sort by" (date edited, date created, title) is remembered on the device.
- **Phones:** swipe a note left for Move / Delete, swipe right to pin, press and hold for all
  actions. On a computer use the "…" button.
- **Editor:** saves by itself while you type. Toolbar: "Aa" (title, heading, subheading, body,
  bold, italic, underline, strikethrough), checklist (tap the circle to tick), bulleted and
  numbered lists, and photos. Photos are made smaller on the phone (max 1600 px, JPEG) and
  stored in `UPLOADS_DIR/notes`, served only to the owner by `/note-image/[id]`.
- **Recently deleted:** restore or delete forever; notes there are removed for good after 30 days.
- Note text is cleaned on the server (`cleanNoteHtml` in `src/lib/notes.js`): only simple
  formatting tags are kept, so a note can never carry scripts, links or outside pictures.

Entry points: "Notes" in the top menu (computer), Profile → Notes, and a quick action on the
home screens. Tables: `note_folders`, `notes`, `note_images` (migration 020).

## Sales page (`/site`)

Public page for learning-center owners: features, roles, plans (prices "on
request" for now — edit `site.plans` in `src/i18n/*.js`) and a "Request a demo"
form. Each request becomes a new lead (source "website", course "LC CRM demo")
and appears in the admin's leads and "Today's tasks". A hidden field stops
simple bots; one address can send 5 requests per 15 minutes. The phone pictures
are in `public/site/` (screenshots of the demo; replace them freely).

## Announcements and absence notices

- Admin → **Announcements** (`/admin/announcements`): a message to all active
  students or to one group. Each student gets it in notifications and as a
  phone push message. The page lists what was sent (to whom, how many, when).
  Table `announcements` (migration 010), code `src/lib/announcements.js`.
- When a teacher marks a student **absent** for today or yesterday, the
  student gets a notice "You missed the lesson" (and a push message). If the
  mark is changed to present or late, the notice is removed. Older dates do not
  send notices (the teacher is only filling in the register).

## Backups

- Every day the server saves a full copy of the database by itself (SQLite
  online backup, safe while the app runs): `data/backups/crm-YYYY-MM-DD.db`
  (folder: `BACKUP_DIR`). The last 30 copies are kept, older ones are deleted.
  Code: `src/lib/backup.js`, started in `src/instrumentation.js`.
- Super admin → Profile → **Backups** (`/super-admin/backups`): list of copies,
  **Download**, and **Make a copy now**. `npm run backup` does the same from the
  command line (overwrites today's copy).
- The copies live on the same server as the app. So that a lost server does not
  lose the data too, turn on the **cloud copy** once the app is hosted: every new
  backup is then also uploaded to S3-compatible storage (Amazon S3, Cloudflare R2,
  Backblaze B2, DigitalOcean Spaces, MinIO). It is off until these are set in
  `.env.local` (restart the app after changing them):

  ```bash
  BACKUP_S3_ENDPOINT=https://s3.eu-central-1.amazonaws.com   # R2: https://<account>.r2.cloudflarestorage.com
  BACKUP_S3_BUCKET=my-center-backups
  BACKUP_S3_ACCESS_KEY=...
  BACKUP_S3_SECRET_KEY=...
  BACKUP_S3_REGION=eu-central-1        # optional, default "auto" (R2); AWS needs the bucket's region
  BACKUP_S3_PREFIX=crm-backups/        # optional folder in the bucket
  ```

  Create a private bucket and a key that may only write to it. Files go to
  `<endpoint>/<bucket>/<prefix>crm-YYYY-MM-DD.db`; set how long they are kept in
  the storage's own lifecycle rules. The Backups page shows the last upload or
  its error; a failed upload never touches the local copy. Code:
  `src/lib/cloud-backup.js` (plain signed PUT, no extra library).
- Restore: stop the app, copy the backup over `data/crm.db` (delete
  `data/crm.db-wal` and `data/crm.db-shm` if they exist), start the app.
- Profile photos (`UPLOADS_DIR`) are files, not in the database: back up that
  folder separately if you need them.

## Demo data

Fill an empty database with a realistic center, for exhibitions and testing:

```bash
npm run demo              # only works when there are no users besides the super admin
npm run demo -- --force   # DELETES all data except the super admin, then loads the demo
```

It creates 2 admins, 30 teachers, 60 groups with schedules, 800 current and 40
former students, 6 months of payments (some debts), 8 weeks of attendance,
weekly homework with grades and notifications, in under a second. Every demo
account uses the password `demo12345`: `admin1`, `teacher01`…`teacher30`,
`student0001`…`student0840`. The super admin keeps its own password.

## Performance

Measured with the demo data (~870 users, 3 000 payments, 17 000 attendance
rows) on `npm start`; every page answers in 10–50 ms. Long lists are sent one
page at a time (`src/lib/paging.js`, `src/components/pager.js`) so phones get
small pages: users 50 per page, payments 30 per page (with name/phone search),
and the monthly report shows the first 50 payments/debtors with a link to the
full list. Migration 007 adds indexes for the latest-payments feed, a group's
attendance by date and notifications per user.

## Search

The magnifier in the header (phones and wide screens) opens `/search`.
Results update while typing (`src/components/search-box.js`), and each role
only finds what it may open (`src/lib/search.js`, plain SQL `LIKE`, at least
2 letters, 10 results per section):

- **Admin / super admin:** students (by name, username, phone, parents'
  phones or group name), staff, groups (by name, teacher or lesson day) and
  payments (by student, group, month like `2026-12`, note or method name).
- **Teacher:** own groups (name or lesson day), their students (also by group
  name), own homework (title, text, due date) and grades (student, homework, comment).
- **Student:** own groups and teachers, lesson days ("Dushanba", "14:00"),
  homework, grades and payments (month, group or method name).

Day and payment-method names are matched in the current language.

## Profile, settings and notifications

- **Profile** (`/profile`) is a settings menu for every role: a card with
  name, role, username, phone and join date, then rows (`src/components/menu.js`):
  personal information (`/profile/personal`), photo (`/profile/photo`),
  security / password (`/profile/security`), language and appearance (choice
  panels, `src/components/sheet-row.js`, native `<dialog>`: slides up on
  phones, centred box on computers), install the app (`/profile/app`), log out.
  The version shown at the bottom is `version` in `src/config/brand.js`.
- **Notifications** (`/notifications`): tabs with counts (all, unread,
  payments, reports; `?f=`), notices grouped by day in the app time zone,
  unread ones marked with a colour bar and a "New" label, "read all" button,
  pulsing placeholders while loading (`loading.js`).

## Start screen and login

- **Splash** (`src/components/splash.js`, animations in `globals.css`): the
  logo tile pops in, a teal-amber ring draws around it, the letters rise,
  then it fades out (about 2.5 s). Shown once per app start (a tiny inline
  script checks `sessionStorage`), never on every page. Respects the
  phone's *reduce motion* setting.
- **Login** (`src/app/login/`): coloured header with the logo and greeting,
  form in a sheet that slides up, icons in fields, show/hide password,
  shake on a wrong password. Light/dark and uz/en/ru like the rest.
- Pages use the full phone screen (`viewport-fit=cover`) with safe-area
  padding for the notch and home bar.

## Roles

| Role          | Can do                                                                    |
| ------------- | ------------------------------------------------------------------------- |
| `super_admin` | Everything, including managing admins. Created automatically.            |
| `admin`       | Manage teachers, students, groups, schedules and payments.               |
| `teacher`     | Manage own groups: students, attendance, homework, grades.               |
| `student`     | See own groups, schedule, attendance, homework, grades, payment status. |
| `parent`      | See everything about their children (read-only) and send online payments. |

All roles log in with a username and password created by an admin.

## Authentication

- Login page: `/login`. Usernames are case-insensitive.
- Passwords are stored as bcrypt hashes (`bcryptjs`).
- On login a random token is stored in an **httpOnly**, `SameSite=Lax` cookie
  named `session` (secure in production). The database keeps only the token's
  SHA-256 hash in the `sessions` table. Sessions last 7 days.
- Logout deletes the session row and the cookie.
- Disabled users (`is_active = 0`) cannot log in and their sessions stop working.
- After 5 wrong passwords for one username, that username is blocked for
  15 minutes (in memory, resets on restart).

### Access rules

| Page           | Who can open it          |
| -------------- | ------------------------ |
| `/super-admin` | super_admin              |
| `/admin`       | admin, super_admin       |
| `/teacher`     | teacher                  |
| `/student`     | student                  |
| `/admin/payments` | admin, super_admin    |
| `/super-admin/reports` | super_admin      |
| `/notifications` | super_admin, student   |
| `/profile`     | everyone signed in       |
| `/dashboard`, `/` | redirects to the user's own page |

`src/proxy.js` sends visitors without a session cookie to `/login`.
The real check is `requireUser([...roles])` from `src/lib/auth`, called at the
top of every protected page. Call it in every future Server Action too.
A user who opens a page of another role is sent to their own dashboard.

## Users and groups (Phase 3)

Pages for `super_admin` and `admin` (links in the header):

- **Users** (`/admin/users`): search by name, username or phone; filter by role
  and status; create, edit (name, phone, username, new password), deactivate
  and activate. The role is fixed after creation.
  - `admin` manages teachers and students only.
  - `super_admin` also manages admins. Super admin accounts are not editable here.
  - Deactivating a user or changing their password logs them out everywhere.
- **Groups** (`/admin/groups`): create and edit name, teacher and monthly fee;
  add or remove lessons (weekday + start/end time); add active students or
  remove students.

Rules live in `src/lib/permissions.js`. Every Server Action checks them again,
so hidden buttons are not the only protection.

## Teacher workspace (Phase 4)

`/teacher` lists only the groups assigned to the logged-in teacher. Each group
(`/teacher/groups/[id]`) has four tabs:

- **Students:** add active students or remove students.
- **Attendance:** pick a date (default: today), mark each student present,
  late or absent, save. Saving again updates the same rows: one row per
  group + student + date (`UNIQUE` in the schema, `ON CONFLICT ... DO UPDATE`).
  Recent lesson dates are listed with counts.
- **Homeworks:** create, edit and delete (title, description, due date).
  Deleting a homework keeps its grades, without the link.
- **Grades:** score 0–100, optional comment, optionally linked to a homework.
  Grading the same student for the same homework again updates that grade.

`requireTeacherGroup()` in `src/lib/teacher.js` checks the teacher owns the
group on every page and every Server Action; other groups return 404.

"Today" uses the `APP_TIMEZONE` env var (default `Asia/Tashkent`).

## Profiles

Every user has a **Profile** page (`/profile`, also the avatar in the header):

- Photo: JPG, PNG or WEBP, up to 2 MB. The real type is checked from the
  file's first bytes. Files are stored in `UPLOADS_DIR/photos`
  (default `data/uploads/photos`, not in git) and served by `/avatar/[id]`
  to signed-in users only. A new photo replaces and deletes the old one.
- Users edit their own phone, date of birth and address; students also
  father's and mother's phone. Users can change their password (current
  password required; other devices are logged out).
- Name, username and role stay admin-only. Admins edit all of these fields,
  and the photo, on the user page.
- **Required:** home address for students and teachers, and the father's
  phone for students (mother's phone stays optional). This is checked on the user
  form, the profile page, lead → student and the Excel import. Older records
  without them still work: they show a "Missing info" mark (users list filter,
  user page and the person's own profile) until someone fills them in.

## Payments and dashboard (Phase 5)

Admins and the super admin open **Payments** (`/admin/payments`):

- Pick a month (`YYYY-MM`, default: current month) and optionally a group
  and a status (paid / debt). Filters live in the URL.
- One row per student per group. The amount defaults to the group's
  `monthly_fee` and can be changed. **Mark paid** saves the amount,
  payment date (default today) and an optional note; **Mark debt** keeps
  the amount and clears the date.
- Saving inserts or updates the same record (`UNIQUE (student_id, group_id,
  month)`), so there are never duplicates. A student with no record yet
  counts as unpaid. Inactive students are shown only if they have a record.

The admin and super admin dashboards show, for a chosen month: active
students, active groups (with at least one active student), collected
amount, number of unpaid rows, and the biggest debtors with a link to the
filtered Payments page.

## Monthly report and notifications (super admin)

- **Payment method**: when marking a payment as paid, choose cash, card,
  bank transfer, Click, Payme or other. The Payments page can filter by it.
- **Joined / left / graduated**: adding a student to a group logs `joined`;
  removing asks for a reason, `left` or `graduated`. The history is kept in
  `enrollment_events` (current members stay in `group_students`).
- **Report** (`/super-admin/reports`, super admin only): for a month, the
  number of students who joined, left or graduated (with names), income by
  payment method and the full payments list, and every debtor with the
  total they owe.
- **Student payment notice**: when a payment becomes paid, the student
  gets "Payment received" with group, month, amount and method. Re-saving
  an already paid record does not notify again; paid again after a debt
  refreshes the same notice.
- **Notifications**: the bell in the header (super admin and students),
  page `/notifications`. For the super admin, when a
  month is over, a "monthly report is ready" notice is created on the next
  page load (no cron job needed; one notice per month). Opening it marks it
  as read and shows that month's report. All notices are created by
  `notify()` in `src/lib/notifications.js`, where phone/browser push can be
  added in the PWA phase.

## Colours and dark mode

Colours are CSS variables in `src/app/globals.css`: one block for light mode
(`:root`) and one for dark mode (`[data-theme="dark"]`).
Palette: **primary** indigo, **secondary** teal, **accent** amber.

Page sections use `<Card tone="primary|secondary|accent">` for soft tinted
panels (for example the date picker and the recent lessons on the attendance page).

Components use the theme names, never raw colours:
`bg-bg`, `bg-surface`, `bg-soft`, `border-line`, `text-fg`, `text-muted`,
`bg-primary`, `text-on-primary`, `text-secondary`, `text-accent`,
`bg-success-soft`, `text-danger`, ... To change the look, edit the variables only.

The sun/moon button switches light and dark mode. The choice is saved in the
`theme` cookie for one year. Default: light.

## Languages

The interface is available in Uzbek (default), English and Russian.
Users switch with the **UZ / EN / RU** buttons on the login page and in the
header. The choice is saved in the `lang` cookie for one year.

Only screen text is translated. Code, database values and URLs stay in English.

- Texts live in `src/i18n/uz.js`, `en.js` and `ru.js` (all three have the same keys).
- In Server Components and Server Actions:
  ```js
  import { getT } from "@/i18n";
  const t = await getT();
  t("dashboard.welcome", { name: user.full_name });
  ```
- Client Components get already translated texts as props from the server page.
- A missing text falls back to English, then to the key.
- When you add a new text, add it to all three files.

## Database

Tables (see `db/migrations/`):

| Table             | Purpose                                                        |
| ----------------- | -------------------------------------------------------------- |
| `users`           | All accounts. `role` is one of the four roles. `phone` is contact info only. |
| `groups`          | A class: name, teacher, monthly fee.                           |
| `group_schedules` | Lesson days and times of a group (`weekday` 1 = Monday … 7 = Sunday). |
| `group_students`  | Which students are in which groups (many-to-many).             |
| `attendance`      | One row per student per lesson date: present, absent or late.  |
| `homeworks`       | Homework given to a group.                                     |
| `grades`          | Scores for a student, optionally linked to a homework.         |
| `users` (003)      | Adds `photo_path`, `birth_date`, `address`, `father_phone`, `mother_phone`. |
| `payments` (004)   | Adds `note` (e.g. cash, card).                                  |
| `payments` (005)   | Adds `method` (cash, card, transfer, click, payme, other).      |
| `enrollment_events` | Joined / left / graduated history per student and group.   |
| `notifications`   | In-app notices per user (monthly report, payment received); `data` JSON (006). |
| `sessions`        | Login sessions (hashed token, user, expiry).                   |
| `payments`        | Monthly status per student and group (`month` = `YYYY-MM`), paid or debt. |

Foreign keys are enforced. Payments are financial records: a user or group
that has payments cannot be deleted (deactivate it with `is_active` instead).

### Changing the schema

Migrations live in `db/migrations/` and run in file-name order.
Applied files are recorded in the `schema_migrations` table and never run twice.

To add a change, create a new file, for example `002_exercises.sql`.
Never edit a migration that has already been applied.

### Reset the local database

Stop the server and delete the `data/` folder (database and uploaded photos). It is recreated on the next start.

## Project structure

```
db/migrations/        SQL migrations
scripts/db-init.js    npm run db:init
src/app/login/        login page, login/logout Server Actions
src/app/(app)/        signed-in pages (shared header) per role
src/app/              other pages (App Router)
src/proxy.js          redirects visitors without a session cookie
src/instrumentation.js  initializes the database on server start
src/i18n/             translations (uz, en, ru) and getT()
src/lib/users.js, groups.js  queries for the management pages
src/lib/teacher.js    teacher access check and queries
src/lib/student.js    student dashboard queries
src/lib/payments.js, reports.js, notifications.js  payments, monthly report, notices
src/app/manifest.js, public/sw.js  installable app (PWA)
src/config/brand.js   logo text, app name, store id (one place)
src/components/splash.js  animated start screen
scripts/app.js, mobile/  Android / iOS apps (Capacitor)
src/lib/dates.js      today / current month in the app time zone
src/lib/validation.js form checks (returns i18n error keys)
src/components/       shared UI (ActionForm, Field, Card, ...)
src/lib/auth/         sessions, requireUser(), roles, login rate limit
src/lib/db/           connection, migration runner, super admin seed
```
