-- Run this once on the existing project database before using the updated app.
-- Select student_management_system in TiDB SQL Editor first.

ALTER TABLE users ADD COLUMN display_name VARCHAR(100) NULL;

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
  CONSTRAINT fk_fee_student FOREIGN KEY (student_id)
    REFERENCES students(student_id) ON DELETE CASCADE,
  INDEX idx_fee_student_status (student_id, status)
);
