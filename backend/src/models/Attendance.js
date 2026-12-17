import { getPool } from "../config/db.js";

const Attendance = {
  /**
   * Upsert multiple attendance records for a given YYYY-MM-DD date inside a transaction.
   */
  async upsertMany({ date, records, markedBy }) {
    const pool = getPool();
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      for (const record of records) {
        await connection.query(
          `INSERT INTO attendance (student_id, date, status, marked_by)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             status = VALUES(status),
             marked_by = VALUES(marked_by)`,
          [Number(record.studentId), date, record.status, markedBy ?? null]
        );
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  /**
   * Return attendance records for a YYYY-MM-DD date joined with student metadata.
   */
  async findByDate(date) {
    const [rows] = await getPool().query(
      `SELECT
         a.id,
         a.student_id AS studentId,
         a.date,
         a.status,
         a.marked_by AS markedBy,
         a.created_at AS createdAt,
         a.updated_at AS updatedAt,
         s.name AS studentName,
         s.roll_number AS studentRollNumber,
         s.course AS studentCourse,
         s.semester AS studentSemester
       FROM attendance a
       INNER JOIN students s ON s.id = a.student_id
       WHERE a.date = ?
       ORDER BY s.roll_number ASC`,
      [date]
    );

    return rows.map((row) => ({
      id: row.id,
      studentId: row.studentId,
      date: row.date,
      status: row.status,
      markedBy: row.markedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      student: {
        id: row.studentId,
        name: row.studentName,
        rollNumber: row.studentRollNumber,
        course: row.studentCourse,
        semester: row.studentSemester,
      },
    }));
  },
};

export default Attendance;
