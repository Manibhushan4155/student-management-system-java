-- Run once in the selected student_management_system database.
ALTER TABLE students
  ADD COLUMN date_of_birth DATE NULL,
  ADD COLUMN gender VARCHAR(30) NULL,
  ADD COLUMN phone VARCHAR(30) NULL,
  ADD COLUMN guardian_name VARCHAR(100) NULL,
  ADD COLUMN guardian_phone VARCHAR(30) NULL,
  ADD COLUMN address VARCHAR(500) NULL,
  ADD COLUMN admission_date DATE NULL;

CREATE TABLE attendance (
  attendance_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id INT UNSIGNED NOT NULL,
  attendance_date DATE NOT NULL,
  status ENUM('Present', 'Absent', 'Late', 'Excused') NOT NULL,
  note VARCHAR(250) NULL,
  marked_by INT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (attendance_id),
  UNIQUE KEY uq_attendance_student_date (student_id, attendance_date),
  CONSTRAINT fk_attendance_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_teacher FOREIGN KEY (marked_by) REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_attendance_date (attendance_date)
);

CREATE TABLE study_notes (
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
