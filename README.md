# Learning Center CRM

A simple CRM for learning centers: users and roles, groups with schedules,
students, attendance, homework, grades and monthly payments.

**Stack:** Next.js (App Router) · Tailwind CSS · SQLite (`better-sqlite3`) · `bcryptjs`.
No ORM: plain SQL.

## Status

- [x] **Phase 1:** project foundation, database schema, auto-created super admin
- [x] **Phase 2:** login, httpOnly cookie sessions, role-based dashboards
- [x] Interface in Uzbek (default), English and Russian
- [x] **Phase 3:** users and groups management
- [x] **Phase 4:** teacher workspace (students, attendance, homeworks, grades)
- [x] Profiles with photos for every role; soft coloured panels
- [x] **Phase 5:** monthly payments and dashboard summary
- [x] Payment methods, monthly report and notifications (super admin)
- [ ] Full student view

## Requirements

- Node.js 22.9 or newer

## Getting started

```bash
npm install
cp .env.example .env.local   # then edit the values
npm run db:init              # optional: create the database now
npm run dev                  # http://localhost:3000
```

The database is also created automatically when the server starts,
so `npm run db:init` is optional.

## Environment variables

| Variable                | Required | Description                                                |
| ----------------------- | -------- | ---------------------------------------------------------- |
| `DATABASE_PATH`         | no       | SQLite file path. Default: `data/crm.db`                   |
| `SUPER_ADMIN_USERNAME`  | first run | Username of the first super admin                         |
| `SUPER_ADMIN_PASSWORD`  | first run | Password of the first super admin (at least 8 characters) |
| `SUPER_ADMIN_FULL_NAME` | no       | Display name. Default: `Super Admin`                       |
| `UPLOADS_DIR`           | no       | Folder for uploaded files. Default: `data/uploads`         |
| `APP_TIMEZONE`          | no       | Time zone for "today" and the current month. Default: `Asia/Tashkent` |
| `SESSION_COOKIE_SECURE` | no       | `true`/`false`. Default: `true` only when `NODE_ENV=production`. Set `false` if you run `npm start` over plain `http://` (not localhost). |

### First super admin

On startup the app checks whether any `super_admin` user exists.
If none exists, it creates one from `SUPER_ADMIN_USERNAME` and
`SUPER_ADMIN_PASSWORD` (the password is stored as a bcrypt hash).
If a super admin already exists, these variables are ignored, so changing
them later does **not** change the existing password.

Change the default password in `.env.local` before the first run.

## Roles

| Role          | Can do (planned)                                                          |
| ------------- | ------------------------------------------------------------------------- |
| `super_admin` | Everything, including managing admins. Created automatically.            |
| `admin`       | Manage teachers, students, groups, schedules and payments.               |
| `teacher`     | Manage own groups: students, attendance, homework, grades.               |
| `student`     | See own groups, schedule, attendance, homework, grades, payment status. |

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
src/lib/dates.js      today / current month in the app time zone
src/lib/validation.js form checks (returns i18n error keys)
src/components/       shared UI (ActionForm, Field, Card, ...)
src/lib/auth/         sessions, requireUser(), roles, login rate limit
src/lib/db/           connection, migration runner, super admin seed
```
