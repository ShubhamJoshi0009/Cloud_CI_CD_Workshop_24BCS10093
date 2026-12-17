import Attendance from "../models/Attendance.js";
import Student from "../models/Student.js";

function isValidIsoDate(dateStr) {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const parsed = new Date(`${dateStr}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === dateStr;
}

// Mark attendance for multiple students
export const markAttendance = async (req, res) => {
  try {
    const { date, records } = req.body || {};

    if (!date || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        message: "Date and attendance records are required",
      });
    }

    if (!isValidIsoDate(date)) {
      return res.status(400).json({
        message: "Invalid date. Expected YYYY-MM-DD",
      });
    }

    const normalizedRecords = [];
    const studentIds = [];

    for (const record of records) {
      const studentId = Number(record?.studentId);
      if (
        !Number.isInteger(studentId) ||
        studentId <= 0 ||
        !["Present", "Absent"].includes(record?.status)
      ) {
        return res.status(400).json({
          message: "Each record needs a valid numeric studentId and status ('Present' or 'Absent')",
        });
      }
      normalizedRecords.push({ studentId, status: record.status });
      studentIds.push(studentId);
    }

    const uniqueIds = [...new Set(studentIds)];
    const existingIds = await Student.findExistingIds(uniqueIds);
    const missingIds = uniqueIds.filter((id) => !existingIds.has(id));

    if (missingIds.length > 0) {
      return res.status(400).json({
        message: `Student not found: ${missingIds[0]}`,
      });
    }

    await Attendance.upsertMany({
      date,
      records: normalizedRecords,
      markedBy: req.admin?.id ?? null,
    });

    return res.status(200).json({
      message: "Attendance saved successfully",
      count: normalizedRecords.length,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Get attendance for a particular date
export const getAttendanceByDate = async (req, res) => {
  try {
    const { date } = req.query;

    if (!isValidIsoDate(date)) {
      return res.status(400).json({
        message: "A valid date (YYYY-MM-DD) is required",
      });
    }

    const attendance = await Attendance.findByDate(date);
    return res.status(200).json(attendance);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
