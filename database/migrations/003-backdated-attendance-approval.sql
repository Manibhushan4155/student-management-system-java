-- Run once in the selected student_management_system database.
ALTER TABLE attendance
  ADD COLUMN approval_status ENUM('Pending', 'Approved', 'Rejected') NOT NULL DEFAULT 'Approved',
  ADD COLUMN reviewed_by INT UNSIGNED NULL,
  ADD COLUMN reviewed_at TIMESTAMP NULL;

ALTER TABLE attendance
  ADD CONSTRAINT fk_attendance_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(user_id) ON DELETE SET NULL;
