import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  createStudent,
  listStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
} from "../controllers/studentController.js";

const router = express.Router();

router.post("/", authMiddleware, createStudent);
router.get("/", listStudents);
router.get("/:id", getStudentById);
router.put("/:id", authMiddleware, updateStudent);
router.delete("/:id", authMiddleware, deleteStudent);

export default router;
