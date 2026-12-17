import dotenv from "dotenv";
import { closePool, connectWithRetry } from "./db.js";
import { initSchema } from "./initDb.js";
import { seedDatabase } from "./seed.js";

dotenv.config();

async function runSeed() {
  try {
    const pool = await connectWithRetry({ retries: 5, delayMs: 1500 });
    await initSchema(pool);
    const summary = await seedDatabase(pool);
    console.log("MySQL seed complete:", summary);
    await closePool();
    process.exit(0);
  } catch (error) {
    console.error("Failed to seed MySQL database:", error);
    await closePool().catch(() => {});
    process.exit(1);
  }
}

runSeed();
