import bcrypt from "bcryptjs";
import { getPool } from "./db.js";

export const DUMMY_STUDENTS = [
  {
    name: "Aarav Sharma",
    rollNumber: "KARGIL-001",
    email: "aarav.sharma@kargildcpd.edu",
    course: "Computer Science",
    semester: 2,
  },
  {
    name: "Zara Fatima",
    rollNumber: "KARGIL-002",
    email: "zara.fatima@kargildcpd.edu",
    course: "Computer Science",
    semester: 4,
  },
  {
    name: "Rigzin Namgyal",
    rollNumber: "KARGIL-003",
    email: "rigzin.namgyal@kargildcpd.edu",
    course: "Information Technology",
    semester: 2,
  },
  {
    name: "Mehak Bano",
    rollNumber: "KARGIL-004",
    email: "mehak.bano@kargildcpd.edu",
    course: "Data Science",
    semester: 6,
  },
  {
    name: "Kabir Verma",
    rollNumber: "KARGIL-005",
    email: "kabir.verma@kargildcpd.edu",
    course: "Electronics & Communication",
    semester: 4,
  },
  {
    name: "Stanzin Dolkar",
    rollNumber: "KARGIL-006",
    email: "stanzin.dolkar@kargildcpd.edu",
    course: "Computer Science",
    semester: 6,
  },
  {
    name: "Tsering Yangchen",
    rollNumber: "KARGIL-007",
    email: "tsering.yangchen@kargildcpd.edu",
    course: "Information Technology",
    semester: 3,
  },
  {
    name: "Rohan Kulkarni",
    rollNumber: "KARGIL-008",
    email: "rohan.kulkarni@kargildcpd.edu",
    course: "Mechanical Engineering",
    semester: 5,
  },
  {
    name: "Amina Khatoon",
    rollNumber: "KARGIL-009",
    email: "amina.khatoon@kargildcpd.edu",
    course: "Data Science",
    semester: 2,
  },
  {
    name: "Vikramaditya Joshi",
    rollNumber: "KARGIL-010",
    email: "vikram.joshi@kargildcpd.edu",
    course: "Electronics & Communication",
    semester: 1,
  },
];

function formatDateOffset(daysOffset) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

/**
 * Populate MySQL with an initial demo admin, dummy students, and sample attendance records
 * when the corresponding tables are empty.
 */
export async function seedDatabase(pool = getPool()) {
  const summary = {
    adminSeeded: false,
    studentsSeeded: 0,
    attendanceSeeded: 0,
  };

  // 1. Seed default admin if none exists
  const [[adminCountRow]] = await pool.query("SELECT COUNT(*) AS total FROM admins");
  let adminId = null;

  if (Number(adminCountRow.total) === 0) {
    const username = (process.env.DEFAULT_ADMIN_USERNAME || "admin").trim();
    const password = process.env.DEFAULT_ADMIN_PASSWORD || "Admin@123456";
    const hashedPassword = await bcrypt.hash(password, 12);

    const [result] = await pool.query(
      "INSERT INTO admins (username, password) VALUES (?, ?)",
      [username, hashedPassword]
    );
    adminId = result.insertId;
    summary.adminSeeded = true;
  } else {
    const [[firstAdmin]] = await pool.query("SELECT id FROM admins ORDER BY id ASC LIMIT 1");
    adminId = firstAdmin?.id ?? null;
  }

  // 2. Seed dummy students if none exist
  const [[studentCountRow]] = await pool.query("SELECT COUNT(*) AS total FROM students");

  if (Number(studentCountRow.total) === 0) {
    for (const student of DUMMY_STUDENTS) {
      await pool.query(
        `INSERT INTO students (name, roll_number, email, course, semester)
         VALUES (?, ?, ?, ?, ?)`,
        [
          student.name,
          student.rollNumber,
          student.email.toLowerCase(),
          student.course,
          student.semester,
        ]
      );
      summary.studentsSeeded += 1;
    }
  }

  // 3. Seed sample attendance for today and yesterday if attendance is empty
  const [[attendanceCountRow]] = await pool.query("SELECT COUNT(*) AS total FROM attendance");

  if (Number(attendanceCountRow.total) === 0) {
    const [studentRows] = await pool.query("SELECT id FROM students ORDER BY id ASC");
    const dates = [formatDateOffset(0), formatDateOffset(-1)];

    for (const [dateIdx, date] of dates.entries()) {
      for (const [idx, student] of studentRows.entries()) {
        const status = (idx + dateIdx) % 5 === 0 ? "Absent" : "Present";
        await pool.query(
          `INSERT INTO attendance (student_id, date, status, marked_by)
           VALUES (?, ?, ?, ?)`,
          [student.id, date, status, adminId]
        );
        summary.attendanceSeeded += 1;
      }
    }
  }

  return summary;
}
