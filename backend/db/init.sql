-- Student Management System - MySQL Schema & Initial Dummy Data
-- Automatically executed by MySQL Docker entrypoint if mounted to /docker-entrypoint-initdb.d

CREATE DATABASE IF NOT EXISTS student_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_management;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  roll_number VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(150) NOT NULL UNIQUE,
  course VARCHAR(100) NOT NULL,
  semester INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_students_course (course),
  INDEX idx_students_semester (semester)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  date DATE NOT NULL,
  status ENUM('Present', 'Absent') NOT NULL,
  marked_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_attendance_student_date (student_id, date),
  INDEX idx_attendance_date (date),
  CONSTRAINT fk_attendance_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_admin FOREIGN KEY (marked_by) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dummy Students (idempotent)
INSERT IGNORE INTO students (name, roll_number, email, course, semester) VALUES
  ('Aarav Sharma', 'KARGIL-001', 'aarav.sharma@kargildcpd.edu', 'Computer Science', 2),
  ('Zara Fatima', 'KARGIL-002', 'zara.fatima@kargildcpd.edu', 'Computer Science', 4),
  ('Rigzin Namgyal', 'KARGIL-003', 'rigzin.namgyal@kargildcpd.edu', 'Information Technology', 2),
  ('Mehak Bano', 'KARGIL-004', 'mehak.bano@kargildcpd.edu', 'Data Science', 6),
  ('Kabir Verma', 'KARGIL-005', 'kabir.verma@kargildcpd.edu', 'Electronics & Communication', 4),
  ('Stanzin Dolkar', 'KARGIL-006', 'stanzin.dolkar@kargildcpd.edu', 'Computer Science', 6),
  ('Tsering Yangchen', 'KARGIL-007', 'tsering.yangchen@kargildcpd.edu', 'Information Technology', 3),
  ('Rohan Kulkarni', 'KARGIL-008', 'rohan.kulkarni@kargildcpd.edu', 'Mechanical Engineering', 5),
  ('Amina Khatoon', 'KARGIL-009', 'amina.khatoon@kargildcpd.edu', 'Data Science', 2),
  ('Vikramaditya Joshi', 'KARGIL-010', 'vikram.joshi@kargildcpd.edu', 'Electronics & Communication', 1);
