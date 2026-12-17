import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  registerAdmin,
  loginAdmin,
  getCurrentAdmin,
} from "../controllers/authController.js";

const router = express.Router();

// First admin registration (protected by setup key)
router.post("/register", registerAdmin);

// Admin login
router.post("/login", loginAdmin);

// Current admin session check
router.get("/me", authMiddleware, getCurrentAdmin);

export default router;
