# Student Management System (Java)

A beginner-friendly Java console project that demonstrates encapsulation, inheritance, abstraction, and polymorphism. It can add, list, find, update, and delete student records. No extra libraries are needed.

This repository also includes `index.html`, a small browser demo for sharing online with GitHub Pages. It stores demo records in the browser's local storage and is separate from the Java console program.

## Folder structure

```text
StudentManagementSystem/
├── README.md
├── index.html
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

## Browser demo

Open `index.html` in a browser. Add, search, edit, and delete records. This browser demo stores records on the current device only; it does not use a shared database. To publish it with GitHub Pages, upload the project files to a GitHub repository, then choose **Settings → Pages → Deploy from a branch → main → /(root)**.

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

