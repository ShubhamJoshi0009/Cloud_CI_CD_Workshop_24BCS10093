import fs from "node:fs";
import mysql from "mysql2/promise";

let pool = null;

/**
 * Build a mysql2 connection pool configuration from environment variables.
 * Supports MYSQL_URL / DATABASE_URL as well as individual DB_* settings for cloud and local MySQL.
 */
export function buildPoolConfig(env = process.env) {
  const connectionUrl = env.MYSQL_URL || env.DATABASE_URL;
  const sslEnabled =
    String(env.DB_SSL || "").toLowerCase() === "true" ||
    Boolean(env.DB_SSL_CA) ||
    (connectionUrl && /ssl-mode=required|ssl=true/i.test(connectionUrl));

  let sslConfig;
  if (sslEnabled) {
    sslConfig = {
      rejectUnauthorized:
        String(env.DB_SSL_REJECT_UNAUTHORIZED || "true").toLowerCase() !== "false",
    };
    if (env.DB_SSL_CA) {
      sslConfig.ca = fs.existsSync(env.DB_SSL_CA)
        ? fs.readFileSync(env.DB_SSL_CA, "utf8")
        : env.DB_SSL_CA.replace(/\\n/g, "\n");
    }
  }

  const baseOptions = {
    waitForConnections: true,
    connectionLimit: Number(env.DB_CONNECTION_LIMIT || 10),
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    dateStrings: ["DATE"],
    ...(sslConfig ? { ssl: sslConfig } : {}),
  };

  if (connectionUrl) {
    const parsed = new URL(connectionUrl);
    return {
      ...baseOptions,
      host: parsed.hostname,
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, "") || env.DB_NAME || "student_management",
    };
  }

  return {
    ...baseOptions,
    host: env.DB_HOST || "localhost",
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USER || "root",
    password: env.DB_PASSWORD ?? "",
    database: env.DB_NAME || "student_management",
  };
}

/**
 * Initialize and return the singleton MySQL pool.
 */
export function getPool() {
  if (!pool) {
    pool = mysql.createPool(buildPoolConfig());
  }
  return pool;
}

/**
 * Override the pool instance (used in automated tests).
 */
export function setPool(customPool) {
  pool = customPool;
}

/**
 * Connect to MySQL with retry/backoff so containerized and cloud services tolerate cold DB startup.
 */
export async function connectWithRetry({ retries = 10, delayMs = 2000 } = {}) {
  const activePool = getPool();
  let lastError;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await activePool.query("SELECT 1");
      return activePool;
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        console.warn(
          `MySQL connection attempt ${attempt}/${retries} failed (${error.code || error.message}). Retrying in ${delayMs}ms...`
        );
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError;
}

/**
 * Verify MySQL connectivity for readiness/health checks.
 */
export async function checkDatabaseHealth() {
  try {
    const activePool = getPool();
    await activePool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

/**
 * Close the active MySQL pool cleanly during graceful shutdown.
 */
export async function closePool() {
  if (pool && typeof pool.end === "function") {
    await pool.end();
    pool = null;
  }
}
