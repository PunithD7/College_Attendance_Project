CREATE DATABASE IF NOT EXISTS college_attendance
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE college_attendance;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_code VARCHAR(30) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  role ENUM('student','lecturer') NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  course VARCHAR(80) NULL,
  semester TINYINT NULL,
  guardian_phone VARCHAR(25) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subjects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subject_code VARCHAR(30) NOT NULL UNIQUE,
  subject_name VARCHAR(120) NOT NULL,
  semester TINYINT NOT NULL,
  lecturer_id INT NOT NULL,
  FOREIGN KEY (lecturer_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS subject_students (
  subject_id INT NOT NULL,
  student_id INT NOT NULL,
  PRIMARY KEY (subject_id, student_id),
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attendance_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subject_id INT NOT NULL,
  class_date DATE NOT NULL,
  recorded_by INT NOT NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_session_per_subject_date (subject_id, class_date),
  FOREIGN KEY (subject_id) REFERENCES subjects(id),
  FOREIGN KEY (recorded_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS attendance_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  student_id INT NOT NULL,
  status ENUM('present','absent') NOT NULL,
  FOREIGN KEY (session_id) REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id),
  UNIQUE KEY one_record_per_student_session (session_id, student_id)
);

CREATE TABLE IF NOT EXISTS internal_marks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  subject_id INT NOT NULL,
  assessment_name VARCHAR(100) NOT NULL,
  marks_obtained DECIMAL(6,2) NOT NULL,
  max_marks DECIMAL(6,2) NOT NULL,
  updated_by INT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id),
  FOREIGN KEY (subject_id) REFERENCES subjects(id),
  FOREIGN KEY (updated_by) REFERENCES users(id),
  UNIQUE KEY one_assessment_per_student_subject (student_id, subject_id, assessment_name),
  CHECK (marks_obtained >= 0),
  CHECK (max_marks > 0),
  CHECK (marks_obtained <= max_marks)
);

CREATE TABLE IF NOT EXISTS notification_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  attendance_record_id INT NOT NULL,
  channel ENUM('sms','whatsapp','demo') NOT NULL DEFAULT 'demo',
  recipient VARCHAR(25) NULL,
  status ENUM('queued','sent','failed','demo_only') NOT NULL DEFAULT 'demo_only',
  message_text VARCHAR(500) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id),
  FOREIGN KEY (attendance_record_id) REFERENCES attendance_records(id)
);
