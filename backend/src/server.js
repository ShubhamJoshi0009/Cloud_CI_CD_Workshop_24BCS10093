import dotenv from "dotenv";
import { createApp } from "./app.js";
import { closePool, connectWithRetry, setPool } from "./config/db.js";
import { createDemoPool } from "./config/demoPool.js";
import { initSchema } from "./config/initDb.js";
import { seedDatabase } from "./config/seed.js";

dotenv.config();

const PORT = Number(process.env.PORT || 5000);
const USE_DEMO_MODE =
  String(process.env.USE_IN_MEMORY_DEMO || "false").toLowerCase() === "true";

function validateRequiredEnv() {
  if (USE_DEMO_MODE) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("USE_IN_MEMORY_DEMO cannot be enabled in production");
    }
    if (!process.env.JWT_SECRET) {
      process.env.JWT_SECRET = "local-demo-jwt-secret-change-in-production-32chars";
    }
    if (!process.env.ADMIN_SETUP_KEY) {
      process.env.ADMIN_SETUP_KEY = "local-demo-setup-key";
    }
    return;
  }

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing in environment configuration");
  }

  const hasUrl = Boolean(process.env.MYSQL_URL || process.env.DATABASE_URL);
  const hasHost = Boolean(process.env.DB_HOST);
  if (!hasUrl && !hasHost) {
    throw new Error(
      "Database config is missing: set MYSQL_URL/DATABASE_URL or DB_HOST"
    );
  }
}

async function startServer() {
  let server;

  try {
    validateRequiredEnv();

    let pool;
    if (USE_DEMO_MODE) {
      pool = createDemoPool();
      setPool(pool);
      console.log("Started in opt-in Local Demo Mode (in-memory MySQL emulation).");
    } else {
      pool = await connectWithRetry({
        retries: Number(process.env.DB_CONNECT_RETRIES || 12),
        delayMs: Number(process.env.DB_CONNECT_RETRY_DELAY_MS || 2000),
      });
      console.log("MySQL Connected Successfully!");
    }

    await initSchema(pool);

    if (String(process.env.SEED_DEMO_DATA || "true").toLowerCase() !== "false") {
      const seedSummary = await seedDatabase(pool);
      if (
        seedSummary.adminSeeded ||
        seedSummary.studentsSeeded > 0 ||
        seedSummary.attendanceSeeded > 0
      ) {
        console.log("Seeded initial demo data:", seedSummary);
      }
    }

    const app = createApp();
    server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Closing HTTP server and database pool...`);
      if (server) {
        await new Promise((resolve) => server.close(resolve));
      }
      await closePool();
      process.exit(0);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("Backend Error:", error.message);
    await closePool().catch(() => {});
    process.exit(1);
  }
}

startServer();
