# Student Management System (Java)

A beginner-friendly Java console project that demonstrates encapsulation, inheritance, abstraction, and polymorphism. It can add, list, find, update, and delete student records. No extra libraries are needed.

This repository also includes a Node.js web application for Vercel, with MySQL storage and separate Admin, Teacher, and Student sign-ins. Admin creates named Teacher accounts, Student accounts, and student records. Teachers can add marks but cannot create or edit student records. Signed-in users can change their own password; the database stores only a salted password hash. Students can view their linked academic details, marks, and assigned demo fee items. The fee flow is only a classroom simulation with fictional, non-payable placeholders. The Java console project remains a separate academic example.

## Folder structure

```text
StudentManagementSystem/
├── README.md
├── index.html
├── api/
│   ├── auth/
│   ├── fees.js
│   ├── marks.js
│   ├── students.js
│   └── users.js
├── database/
│   ├── create-local-database.sql
│   ├── schema.sql
│   └── migrations/
│       └── 001_teacher-names-and-fees.sql
├── docs/
│   └── PROJECT_GUIDE.md
├── lib/
├── package.json
├── server.js
├── vercel.json
└── src/
    └── StudentManagementSystem.java
```

## Compile and run the Java project

Install a Java Development Kit (JDK), version 8 or newer. Open a terminal in the project folder.

```text
javac -encoding UTF-8 -d out src/StudentManagementSystem.java
java -cp out StudentManagementSystem
```

If `javac` or `java` is not recognized, install a JDK and make sure its `bin` folder is on PATH, then open a new terminal.

## Run the MySQL web application locally

Install Node.js 20 or newer and MySQL 8.0 or newer.

1. In MySQL Workbench, run `database/create-local-database.sql` once to create the local database.
2. Select `student_management_system` in Workbench, then run `database/schema.sql` to create the student, account, subject, marks, and fee tables.
3. Copy `.env.example` to `.env`. Fill in the MySQL username and password, and replace `SESSION_SECRET`, `BOOTSTRAP_ADMIN_EMAIL`, and `BOOTSTRAP_ADMIN_PASSWORD` with private values. The initial admin password must be at least 12 characters.
4. From a terminal in this project folder, run:

```text
npm install
npm start
```

5. Open `http://localhost:3000`, choose **Admin**, and sign in with the Admin email and password from `.env`. The first Admin account is created automatically when the app first connects to the database. After it is created, remove `BOOTSTRAP_ADMIN_PASSWORD` from `.env`.
6. In the Admin panel, add student records first. Then create each Student login and link it to a student record. For Teacher logins, enter the Teacher name. Share each initial login privately.
7. Only Admin can create/edit student records. Admin and Teacher can add or update marks. Students can see only their linked profile, marks, and assigned fee items. Fee submission is a demo status only; no payment is processed.

Passwords are stored as salted hashes. The browser receives an HTTP-only session cookie; role checks happen in the API as well as the interface. Do not put `.env` values in GitHub or send them in chat. The sample fee screen never sends money and uses fictional, non-payable placeholders. This is a college project starter, not a finished system for real school records.

## Deploy on Vercel

Vercel needs an internet-hosted MySQL database; a MySQL server running only on your PC cannot be reached by the deployed site. First create/select a hosted MySQL database and run `database/schema.sql` against it. Then add these keys under the Vercel project's Environment Variables, using the values supplied by the database host and your own private values:

```text
MYSQL_HOST
MYSQL_PORT
MYSQL_USER
MYSQL_PASSWORD
MYSQL_DATABASE
MYSQL_SSL
SESSION_SECRET
BOOTSTRAP_ADMIN_EMAIL
BOOTSTRAP_ADMIN_PASSWORD
```

Use `MYSQL_SSL=true` when the database host requires TLS. The Vercel Functions run in Singapore (`sin1`) to keep them near the TiDB instance in Singapore; static pages continue to be delivered through Vercel's CDN. Initial page data loads in parallel. Trigger a new deployment after saving environment variables. Sign in with the Admin credentials to create Teacher and Student accounts. Remove `BOOTSTRAP_ADMIN_PASSWORD` from Vercel after the first Admin account has been created, then redeploy. Never commit real environment values to the public repository.

Teacher and Student users can open **Change password**, enter their current password, and save a new password of at least 12 characters. Passwords are salted and hashed before they are stored in MySQL. The current device stays signed in, and older sessions are ended.

## Update an existing live database

If the database was already created with an earlier version of this project, do not rerun the full schema. In TiDB SQL Editor, select `student_management_system`, then run `database/migrations/001_teacher-names-and-fees.sql` once. This adds the teacher display-name field and fee table while keeping existing records. Apply the migration before deploying the new app version.

## Where to edit

See `docs/PROJECT_GUIDE.md` for a section-by-section map of the web app, APIs, database, login, and Java assignment files.

## Sample console session

```text
=== Student Management System ===

1. Add student
2. List students
3. Find student by ID
4. Update student name and course
5. Delete student
0. Exit
Choose an option: 1
Student ID: 101
Student name: Maya Patel
Course: Computer Science
Student added.

1. Add student
2. List students
3. Find student by ID
4. Update student name and course
5. Delete student
0. Exit
Choose an option: 2

--- Student records ---
ID: 101 | Name: Maya Patel | Course: Computer Science

1. Add student
2. List students
3. Find student by ID
4. Update student name and course
5. Delete student
0. Exit
Choose an option: 0
Goodbye!
```

## OOP ideas in the code

- **Encapsulation:** `Person.name` and the student's fields are private. Getters and setters provide controlled access and check values.
- **Inheritance:** `Student extends Person`, so a student has a name from `Person` and its own student-specific details.
- **Abstraction:** `Person` is abstract. It describes a general person and requires `displayDetails()`, but cannot be used to create a generic person directly.
- **Polymorphism:** the list loop uses the parent type `Person` and calls `displayDetails()`. Java runs the method implemented by the actual `Student` object.

## How the console menu works

Choose a number for an action. Student IDs must be unique and positive. Records are held in an `ArrayList` and reset when the console program exits.
