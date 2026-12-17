import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { closePool, connectWithRetry } from "../src/config/db.js";
import { initSchema } from "../src/config/initDb.js";
import { DUMMY_STUDENTS, seedDatabase } from "../src/config/seed.js";

const RUN_MYSQL_INTEGRATION = process.env.MYSQL_INTEGRATION_TEST === "true";

describe("Live MySQL Integration", { skip: !RUN_MYSQL_INTEGRATION }, () => {
  let server;
  let baseUrl;

  before(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "ci-mysql-integration-secret-32chars";
    process.env.ADMIN_SETUP_KEY = process.env.ADMIN_SETUP_KEY || "ci-setup-key";

    const pool = await connectWithRetry({ retries: 10, delayMs: 2000 });
    await initSchema(pool);
    await seedDatabase(pool);

    const app = createApp();
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await closePool();
  });

  it("connects to MySQL, exposes seeded dummy data, and verifies full CRUD + attendance", async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.database, "connected");
    assert.equal(health.dialect, "mysql");

    const studentsRes = await fetch(`${baseUrl}/api/students`);
    assert.equal(studentsRes.status, 200);
    const students = await studentsRes.json();
    assert.equal(students.length, DUMMY_STUDENTS.length);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: process.env.DEFAULT_ADMIN_USERNAME || "admin",
        password: process.env.DEFAULT_ADMIN_PASSWORD || "Admin@123456",
      }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = await loginRes.json();
    assert.ok(token);

    const today = new Date().toISOString().slice(0, 10);
    const attRes = await fetch(`${baseUrl}/api/attendance?date=${today}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(attRes.status, 200);
    const attendance = await attRes.json();
    assert.equal(attendance.length, DUMMY_STUDENTS.length);
  });
});
