# Project editing guide

This folder map shows where to make common changes. Keep the main files in their current locations so the Vercel site continues to work.

## Web pages and design

- `index.html` — sign-in screen, Admin/Teacher/Student panels, forms, tables, and page styling.
- The fee screen in `index.html` is a demo. Its UPI/bank values are fictional placeholders and do not make payments.

## Login and account roles

- `api/auth/login.js` — checks the selected role, email, and password.
- `api/auth/me.js` and `api/auth/logout.js` — restore or end a signed-in session.
- `api/users.js` — Admin creates named Teacher accounts and linked Student accounts.
- `api/attendance.js` — Teachers and Admin record attendance. Teacher entries for today are approved immediately; an earlier date is Pending until Admin approves or rejects it. Students see only approved entries. Future dates are blocked.
- `api/notes.js` — Admin/Teacher upload class notes; signed-in students can download shared files.
- `api/auth/password.js` — signed-in users change their own password after confirming the current password; the database receives only the salted hash.
- `lib/auth.js` — password hashing, session cookies, and server-side role checks.
- `vercel.json` — places Vercel Functions in Singapore near the TiDB database; `index.html` stays CDN-served.
- `lib/db.js` — reuses a MySQL connection pool. The first Admin setup check is cached for each running app instance, and page data requests run in parallel.

## Student records and marks

- `api/students.js` — Admin creates/edits student records. Teacher accounts can read the class list needed for marks, but cannot create or edit student records.
- `api/marks.js` — Admin and Teacher add marks; students can view marks for their linked student record in the separate **My marks** section.
- Student profile form in `index.html` — stores optional date of birth, gender, phone, guardian, address, and admission date details.

## Fees

- `api/fees.js` — Admin assigns fee items and reviews demo submissions; each Student can submit only their own assigned fee.
- Fee statuses are `Due`, `Submitted`, and `Verified`. They are practice statuses only; no money moves.

## Database

- `database/schema.sql` — complete schema for a brand-new database.
- `database/migrations/001_teacher-names-and-fees.sql` — one-time update for the existing live database; adds Teacher names and fee records while preserving existing data.
- `database/migrations/002-attendance-notes-student-details.sql` — one-time update that adds attendance, downloadable study notes, and optional profile detail columns.
- `database/migrations/003-backdated-attendance-approval.sql` — one-time update that adds Admin approval fields for teacher attendance entered for earlier dates.
- `study_notes.file_data` stores uploaded files in MySQL. Uploads accept PDF, TXT, DOCX, and PPTX up to 2 MB.
- `lib/db.js` — reads the private MySQL connection settings.

## Java assignment

- `src/StudentManagementSystem.java` — separate console assignment demonstrating Java OOP.
- `README.md` — compile/run instructions and Vercel setup.
