import cors from "cors";
import express from "express";
import helmet from "helmet";
import { checkDatabaseHealth, getPool } from "./config/db.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";

function buildCorsOptions() {
  const configuredOrigin = process.env.CORS_ORIGIN;
  if (!configuredOrigin || configuredOrigin.trim() === "*") {
    return { origin: true, credentials: true };
  }
  const allowedOrigins = configuredOrigin
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return {
    origin: allowedOrigins,
    credentials: true,
  };
}

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors(buildCorsOptions()));
  app.use(express.json({ limit: "1mb" }));

  // Root endpoint
  app.get("/", (req, res) => {
    res.json({
      message: "Student Management System Backend is Running!",
      database: "mysql",
    });
  });

  // Liveness probe for container orchestrators
  app.get("/api/health/live", (req, res) => {
    res.status(200).json({
      status: "ok",
      uptime: Math.round(process.uptime()),
    });
  });

  // Readiness probe (verifies MySQL connection)
  app.get("/api/health", async (req, res) => {
    const connected = await checkDatabaseHealth();
    const isDemo = Boolean(getPool()?.isDemo);
    res.status(connected ? 200 : 503).json({
      status: connected ? "ok" : "unavailable",
      database: connected ? "connected" : "disconnected",
      dialect: isDemo ? "mysql-demo-in-memory" : "mysql",
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // Feature APIs
  app.use("/api/auth", authRoutes);
  app.use("/api/students", studentRoutes);
  app.use("/api/attendance", attendanceRoutes);

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Central error handler
  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ message: "Invalid JSON payload" });
    }
    console.error("Unhandled API error:", err);
    return res.status(err.status || 500).json({
      message: err.message || "Internal server error",
    });
  });

  return app;
}
