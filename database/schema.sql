-- Run this script after selecting the target database in MySQL Workbench.
-- On a hosted MySQL service, select the database created for this project first.

CREATE TABLE IF NOT EXISTS students (
  student_id INT UNSIGNED NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  course VARCHAR(100) NOT NULL,
  academic_year TINYINT UNSIGNED NOT NULL DEFAULT 1,
  gpa DECIMAL(3,1) NULL,
  attendance_percent TINYINT UNSIGNED NULL,
  date_of_birth DATE NULL,
  gender VARCHAR(30) NULL,
  phone VARCHAR(30) NULL,
  guardian_name VARCHAR(100) NULL,
  guardian_phone VARCHAR(30) NULL,
  address VARCHAR(500) NULL,
  admission_date DATE NULL,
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

CREATE TABLE IF NOT EXISTS users (
  user_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(190) NOT NULL,
  display_name VARCHAR(100) NULL,
  password_salt CHAR(32) NOT NULL,
  password_hash CHAR(128) NOT NULL,
  role ENUM('admin', 'teacher', 'student') NOT NULL,
  student_id INT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  session_version INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_student (student_id),
  CONSTRAINT fk_users_student FOREIGN KEY (student_id)
    REFERENCES students(student_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS subjects (
  subject_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  subject_name VARCHAR(100) NOT NULL,
  PRIMARY KEY (subject_id),
  UNIQUE KEY uq_subject_name (subject_name)
);

CREATE TABLE IF NOT EXISTS marks (
  mark_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  assessment_name VARCHAR(100) NOT NULL,
  semester TINYINT UNSIGNED NOT NULL,
  marks_obtained DECIMAL(6,2) NOT NULL,
  max_marks DECIMAL(6,2) NOT NULL,
  updated_by INT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (mark_id),
  UNIQUE KEY uq_marks_record (student_id, subject_id, assessment_name, semester),
  CONSTRAINT chk_mark_semester CHECK (semester BETWEEN 1 AND 8),
  CONSTRAINT chk_mark_max CHECK (max_marks > 0),
  CONSTRAINT chk_mark_value CHECK (marks_obtained >= 0 AND marks_obtained <= max_marks),
  CONSTRAINT fk_marks_student FOREIGN KEY (student_id)
    REFERENCES students(student_id) ON DELETE CASCADE,
  CONSTRAINT fk_marks_subject FOREIGN KEY (subject_id)
    REFERENCES subjects(subject_id),
  CONSTRAINT fk_marks_editor FOREIGN KEY (updated_by)
    REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_marks_student (student_id)
);

CREATE TABLE IF NOT EXISTS fee_invoices (
  fee_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  fee_title VARCHAR(100) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  due_date DATE NULL,
  status ENUM('Due', 'Submitted', 'Verified') NOT NULL DEFAULT 'Due',
  payment_method ENUM('UPI Demo', 'Bank Demo') NULL,
  reference_note VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (fee_id),
  CONSTRAINT chk_fee_amount CHECK (amount > 0),
  CONSTRAINT fk_fee_student FOREIGN KEY (student_id)
    REFERENCES students(student_id) ON DELETE CASCADE,
  INDEX idx_fee_student_status (student_id, status)
);

CREATE TABLE IF NOT EXISTS attendance (
  attendance_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  attendance_date DATE NOT NULL,
  status ENUM('Present', 'Absent', 'Late', 'Excused') NOT NULL,
  note VARCHAR(250) NULL,
  marked_by INT UNSIGNED NULL,
  approval_status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Approved',
  reviewed_by INT UNSIGNED NULL,
  reviewed_at TIMESTAMP NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (attendance_id),
  UNIQUE KEY uq_attendance_student_date (student_id, attendance_date),
  CONSTRAINT fk_attendance_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_teacher FOREIGN KEY (marked_by) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT fk_attendance_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_attendance_date (attendance_date)
);

CREATE TABLE IF NOT EXISTS study_notes (
  note_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(120) NOT NULL,
  subject VARCHAR(100) NOT NULL,
  file_name VARCHAR(180) NOT NULL,
  mime_type VARCHAR(120) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  file_data MEDIUMBLOB NOT NULL,
  uploaded_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (note_id),
  CONSTRAINT fk_notes_uploader FOREIGN KEY (uploaded_by) REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_notes_created (created_at)
);
