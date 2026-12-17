/**
 * Lightweight in-memory MySQL-compatible pool used only when USE_IN_MEMORY_DEMO=true
 * (local preview without a MySQL server) and in automated unit/API tests.
 */
export function createDemoPool() {
  let state;

  function reset() {
    state = {
      healthy: true,
      nextAdminId: 1,
      nextStudentId: 1,
      nextAttendanceId: 1,
      admins: [],
      students: [],
      attendance: [],
    };
  }

  reset();

  async function query(sql, params = []) {
    const normalized = sql.replace(/\s+/g, " ").trim();

    if (normalized === "SELECT 1") {
      if (!state.healthy) {
        throw new Error("DB down");
      }
      return [[{ 1: 1 }]];
    }

    if (normalized.startsWith("CREATE TABLE IF NOT EXISTS")) {
      return [{ affectedRows: 0 }];
    }

    if (normalized === "SELECT COUNT(*) AS total FROM admins") {
      return [[{ total: state.admins.length }]];
    }

    if (normalized === "SELECT COUNT(*) AS total FROM students") {
      return [[{ total: state.students.length }]];
    }

    if (normalized === "SELECT COUNT(*) AS total FROM attendance") {
      return [[{ total: state.attendance.length }]];
    }

    if (normalized === "SELECT id FROM admins ORDER BY id ASC LIMIT 1") {
      const first = state.admins[0];
      return [first ? [{ id: first.id }] : []];
    }

    if (normalized === "SELECT id FROM students ORDER BY id ASC") {
      return [state.students.map((s) => ({ id: s.id }))];
    }

    if (normalized.startsWith("SELECT id, username, password")) {
      const username = params[0];
      const found = state.admins.find((a) => a.username === username);
      return [found ? [{ ...found }] : []];
    }

    if (normalized.startsWith("SELECT id, username, created_at")) {
      const id = Number(params[0]);
      const found = state.admins.find((a) => a.id === id);
      return [
        found
          ? [
              {
                id: found.id,
                username: found.username,
                createdAt: found.createdAt,
                updatedAt: found.updatedAt,
              },
            ]
          : [],
      ];
    }

    if (normalized.startsWith("INSERT INTO admins")) {
      const [username, password] = params;
      if (state.admins.some((a) => a.username === username)) {
        const err = new Error("Duplicate entry");
        err.code = "ER_DUP_ENTRY";
        throw err;
      }
      const admin = {
        id: state.nextAdminId++,
        username,
        password,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      state.admins.push(admin);
      return [{ insertId: admin.id }];
    }

    if (
      normalized.includes("FROM students") &&
      normalized.startsWith("SELECT id FROM students WHERE id IN")
    ) {
      const idSet = new Set(params.map(Number));
      return [
        state.students
          .filter((s) => idSet.has(s.id))
          .map((s) => ({ id: s.id })),
      ];
    }

    if (
      normalized.startsWith("SELECT") &&
      normalized.includes("FROM students WHERE id = ?")
    ) {
      const id = Number(params[0]);
      const found = state.students.find((s) => s.id === id);
      return [found ? [{ ...found }] : []];
    }

    if (
      normalized.includes("FROM students") &&
      normalized.includes("ORDER BY created_at DESC")
    ) {
      let rows = [...state.students];
      if (normalized.includes("WHERE")) {
        // Basic filter support for optional query parameters
        let paramIdx = 0;
        if (normalized.includes("name LIKE ?")) {
          const term = String(params[paramIdx] || "")
            .replace(/^%|%$/g, "")
            .toLowerCase();
          paramIdx += 4;
          rows = rows.filter((s) =>
            [s.name, s.rollNumber, s.email, s.course].some((v) =>
              String(v).toLowerCase().includes(term)
            )
          );
        }
        if (normalized.includes("course = ?")) {
          const course = params[paramIdx++];
          rows = rows.filter((s) => s.course === course);
        }
        if (normalized.includes("semester = ?")) {
          const semester = Number(params[paramIdx++]);
          rows = rows.filter((s) => Number(s.semester) === semester);
        }
      }
      return [rows.reverse().map((s) => ({ ...s }))];
    }

    if (normalized.startsWith("INSERT INTO students")) {
      const [name, rollNumber, email, course, semester] = params;
      if (
        state.students.some(
          (s) => s.rollNumber === rollNumber || s.email === email
        )
      ) {
        const err = new Error("Duplicate entry");
        err.code = "ER_DUP_ENTRY";
        throw err;
      }
      const student = {
        id: state.nextStudentId++,
        name,
        rollNumber,
        email,
        course,
        semester: Number(semester),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      state.students.push(student);
      return [{ insertId: student.id }];
    }

    if (normalized.startsWith("UPDATE students SET")) {
      const [name, rollNumber, email, course, semester, rawId] = params;
      const id = Number(rawId);
      const student = state.students.find((s) => s.id === id);
      if (!student) return [{ affectedRows: 0 }];
      if (
        state.students.some(
          (s) =>
            s.id !== id && (s.rollNumber === rollNumber || s.email === email)
        )
      ) {
        const err = new Error("Duplicate entry");
        err.code = "ER_DUP_ENTRY";
        throw err;
      }
      Object.assign(student, {
        name,
        rollNumber,
        email,
        course,
        semester: Number(semester),
        updatedAt: new Date().toISOString(),
      });
      return [{ affectedRows: 1 }];
    }

    if (normalized.startsWith("DELETE FROM students WHERE id = ?")) {
      const id = Number(params[0]);
      const idx = state.students.findIndex((s) => s.id === id);
      if (idx === -1) return [{ affectedRows: 0 }];
      state.students.splice(idx, 1);
      state.attendance = state.attendance.filter((a) => a.studentId !== id);
      return [{ affectedRows: 1 }];
    }

    if (normalized.startsWith("INSERT INTO attendance")) {
      const [studentId, date, status, markedBy] = params;
      const existing = state.attendance.find(
        (a) => a.studentId === Number(studentId) && a.date === date
      );
      if (existing) {
        existing.status = status;
        existing.markedBy = markedBy;
      } else {
        state.attendance.push({
          id: state.nextAttendanceId++,
          studentId: Number(studentId),
          date,
          status,
          markedBy,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      return [{ affectedRows: 1 }];
    }

    if (normalized.includes("FROM attendance a INNER JOIN students s")) {
      const date = params[0];
      const rows = state.attendance
        .filter((a) => a.date === date)
        .map((a) => {
          const student = state.students.find((s) => s.id === a.studentId);
          return {
            id: a.id,
            studentId: a.studentId,
            date: a.date,
            status: a.status,
            markedBy: a.markedBy,
            createdAt: a.createdAt,
            updatedAt: a.updatedAt,
            studentName: student.name,
            studentRollNumber: student.rollNumber,
            studentCourse: student.course,
            studentSemester: student.semester,
          };
        })
        .sort((a, b) => a.studentRollNumber.localeCompare(b.studentRollNumber));
      return [rows];
    }

    throw new Error(`Unhandled demo SQL: ${normalized}`);
  }

  return {
    isDemo: true,
    query,
    async getConnection() {
      return {
        beginTransaction: async () => {},
        commit: async () => {},
        rollback: async () => {},
        release: () => {},
        query,
      };
    },
    async end() {},
    setHealthy(value) {
      state.healthy = value;
    },
    reset,
  };
}
