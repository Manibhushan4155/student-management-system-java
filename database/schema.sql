-- Starter MySQL schema for the Student Management System academic project.
-- Run this in MySQL Workbench or the MySQL command line.

CREATE DATABASE IF NOT EXISTS student_management_system
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_management_system;

CREATE TABLE IF NOT EXISTS students (
  student_id INT UNSIGNED NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  course VARCHAR(100) NOT NULL,
  academic_year TINYINT UNSIGNED NOT NULL DEFAULT 1,
  gpa DECIMAL(3,1) NULL,
  attendance_percent TINYINT UNSIGNED NULL,
  enrollment_status ENUM('Active', 'Inactive', 'Probation') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id),
  CONSTRAINT chk_student_year CHECK (academic_year BETWEEN 1 AND 4),
  CONSTRAINT chk_student_gpa CHECK (gpa IS NULL OR gpa BETWEEN 0 AND 10),
  CONSTRAINT chk_student_attendance CHECK (attendance_percent IS NULL OR attendance_percent BETWEEN 0 AND 100),
  INDEX idx_students_course (course),
  INDEX idx_students_status (enrollment_status)
);

