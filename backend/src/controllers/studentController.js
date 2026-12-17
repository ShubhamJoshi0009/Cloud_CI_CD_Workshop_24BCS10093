import Student from "../models/Student.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parsePositiveId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

function validateStudentPayload(body) {
  const { name, rollNumber, email, course, semester } = body || {};

  if (!name || typeof name !== "string" || !name.trim()) {
    return { error: "Student name is required" };
  }
  if (!rollNumber || typeof rollNumber !== "string" || !rollNumber.trim()) {
    return { error: "Roll number is required" };
  }
  if (!email || typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    return { error: "A valid email address is required" };
  }
  if (!course || typeof course !== "string" || !course.trim()) {
    return { error: "Course is required" };
  }

  const parsedSemester = Number(semester);
  if (!Number.isInteger(parsedSemester) || parsedSemester < 1 || parsedSemester > 12) {
    return { error: "Semester must be an integer between 1 and 12" };
  }

  return {
    data: {
      name: name.trim(),
      rollNumber: rollNumber.trim(),
      email: email.trim().toLowerCase(),
      course: course.trim(),
      semester: parsedSemester,
    },
  };
}

export const createStudent = async (req, res) => {
  try {
    const { data, error } = validateStudentPayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const student = await Student.create(data);
    return res.status(201).json({
      message: "Student added successfully",
      student,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "A student with this roll number or email already exists",
      });
    }
    return res.status(500).json({ message: error.message });
  }
};

export const listStudents = async (req, res) => {
  try {
    const { search, course, semester } = req.query;
    const students = await Student.findAll({ search, course, semester });
    return res.status(200).json(students);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getStudentById = async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json(student);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateStudent = async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const { data, error } = validateStudentPayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const student = await Student.updateById(id, data);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json({
      message: "Student updated successfully",
      student,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "A student with this roll number or email already exists",
      });
    }
    return res.status(500).json({ message: error.message });
  }
};

export const deleteStudent = async (req, res) => {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const deleted = await Student.deleteById(id);
    if (!deleted) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json({ message: "Student deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
