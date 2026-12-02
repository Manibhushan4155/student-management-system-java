# Project editing guide

This folder map shows where to make common changes. Keep the main files in their current locations so the Vercel site continues to work.

## Web pages and design

- `index.html` — sign-in screen, Admin/Teacher/Student panels, forms, tables, and page styling.
- The fee screen in `index.html` is a demo. Its UPI/bank values are fictional placeholders and do not make payments.

## Login and account roles

- `api/auth/login.js` — checks the selected role, email, and password.
- `api/auth/me.js` and `api/auth/logout.js` — restore or end a signed-in session.
- `api/users.js` — Admin creates named Teacher accounts and linked Student accounts.
- `lib/auth.js` — password hashing, session cookies, and server-side role checks.

## Student records and marks

- `api/students.js` — Admin creates/edits student records. Teacher accounts can read the class list needed for marks, but cannot create or edit student records.
- `api/marks.js` — Admin and Teacher add marks; students can view marks for their linked student record.

## Fees

- `api/fees.js` — Admin assigns fee items and reviews demo submissions; each Student can submit only their own assigned fee.
- Fee statuses are `Due`, `Submitted`, and `Verified`. They are practice statuses only; no money moves.

## Database

- `database/schema.sql` — complete schema for a brand-new database.
- `database/migrations/001_teacher-names-and-fees.sql` — one-time update for the existing live database; adds Teacher names and fee records while preserving existing data.
- `lib/db.js` — reads the private MySQL connection settings.

## Java assignment

- `src/StudentManagementSystem.java` — separate console assignment demonstrating Java OOP.
- `README.md` — compile/run instructions and Vercel setup.
