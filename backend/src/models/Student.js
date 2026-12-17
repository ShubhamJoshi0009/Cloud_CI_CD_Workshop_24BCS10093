import { getPool } from "../config/db.js";

const STUDENT_COLUMNS = `
  id,
  name,
  roll_number AS rollNumber,
  email,
  course,
  semester,
  created_at AS createdAt,
  updated_at AS updatedAt
`;

const Student = {
  async findAll({ search, course, semester } = {}) {
    const conditions = [];
    const params = [];

    if (search && search.trim()) {
      const likeTerm = `%${search.trim()}%`;
      conditions.push(
        "(name LIKE ? OR roll_number LIKE ? OR email LIKE ? OR course LIKE ?)"
      );
      params.push(likeTerm, likeTerm, likeTerm, likeTerm);
    }

    if (course && course.trim()) {
      conditions.push("course = ?");
      params.push(course.trim());
    }

    if (semester !== undefined && semester !== null && semester !== "") {
      conditions.push("semester = ?");
      params.push(Number(semester));
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await getPool().query(
      `SELECT ${STUDENT_COLUMNS} FROM students ${whereClause} ORDER BY created_at DESC, id DESC`,
      params
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await getPool().query(
      `SELECT ${STUDENT_COLUMNS} FROM students WHERE id = ? LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findExistingIds(ids) {
    if (!ids.length) return new Set();
    const placeholders = ids.map(() => "?").join(", ");
    const [rows] = await getPool().query(
      `SELECT id FROM students WHERE id IN (${placeholders})`,
      ids
    );
    return new Set(rows.map((row) => Number(row.id)));
  },

  async create({ name, rollNumber, email, course, semester }) {
    const [result] = await getPool().query(
      `INSERT INTO students (name, roll_number, email, course, semester)
       VALUES (?, ?, ?, ?, ?)`,
      [
        name.trim(),
        rollNumber.trim(),
        email.trim().toLowerCase(),
        course.trim(),
        Number(semester),
      ]
    );
    return this.findById(result.insertId);
  },

  async updateById(id, { name, rollNumber, email, course, semester }) {
    const [result] = await getPool().query(
      `UPDATE students
       SET name = ?, roll_number = ?, email = ?, course = ?, semester = ?
       WHERE id = ?`,
      [
        name.trim(),
        rollNumber.trim(),
        email.trim().toLowerCase(),
        course.trim(),
        Number(semester),
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return this.findById(id);
  },

  async deleteById(id) {
    const [result] = await getPool().query("DELETE FROM students WHERE id = ?", [id]);
    return result.affectedRows > 0;
  },
};

export default Student;
