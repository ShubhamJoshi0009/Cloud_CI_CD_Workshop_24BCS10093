import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";

// 1. Register Admin - Requires Setup Key
export const registerAdmin = async (req, res) => {
  try {
    const { username, password, setupKey } = req.body || {};

    if (!process.env.ADMIN_SETUP_KEY || setupKey !== process.env.ADMIN_SETUP_KEY) {
      return res.status(403).json({
        message: "Invalid Admin setup key",
      });
    }

    if (!username || typeof username !== "string" || username.trim().length < 3) {
      return res.status(400).json({
        message: "Username must be at least 3 characters",
      });
    }

    if (!password || typeof password !== "string" || password.length < 12) {
      return res.status(400).json({
        message: "Username and a password of at least 12 characters are required",
      });
    }

    const existingAdmin = await Admin.findByUsername(username);
    if (existingAdmin) {
      return res.status(409).json({
        message: "Admin already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const admin = await Admin.create({
      username: username.trim(),
      password: hashedPassword,
    });

    return res.status(201).json({
      message: "Admin registered successfully",
      id: admin.id,
      username: admin.username,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Admin already exists" });
    }
    return res.status(500).json({
      message: "Admin registration failed",
    });
  }
};

// 2. Admin Login
export const loginAdmin = async (req, res) => {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({
        message: "Username and password are required",
      });
    }

    const admin = await Admin.findByUsername(String(username));

    if (!admin || !(await bcrypt.compare(String(password), admin.password))) {
      return res.status(401).json({
        message: "Invalid username or password",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Authentication configuration is missing",
      });
    }

    const token = jwt.sign(
      {
        id: admin.id,
        username: admin.username,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "2h",
      }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      admin: {
        id: admin.id,
        username: admin.username,
      },
    });
  } catch {
    return res.status(500).json({
      message: "Login failed",
    });
  }
};

// 3. Current authenticated admin profile
export const getCurrentAdmin = async (req, res) => {
  return res.status(200).json({
    admin: {
      id: req.admin.id,
      username: req.admin.username,
    },
  });
};
