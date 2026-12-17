import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { buildPoolConfig, setPool } from "../src/config/db.js";
import { createDemoPool } from "../src/config/demoPool.js";

describe("MySQL Pool Config & Backend API", () => {
  let server;
  let baseUrl;
  let mockPool;

  before(async () => {
    process.env.JWT_SECRET = "test-jwt-secret-key-at-least-32-chars";
    process.env.ADMIN_SETUP_KEY = "test-setup-key";

    mockPool = createDemoPool();
    setPool(mockPool);

    const app = createApp();
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    setPool(null);
  });

  beforeEach(() => {
    mockPool.reset();
  });

  it("parses MYSQL_URL and SSL flags cleanly", () => {
    const config = buildPoolConfig({
      MYSQL_URL: "mysql://cloud_user:s3cr3t@db.example.com:3307/sms_prod?ssl-mode=REQUIRED",
      DB_CONNECTION_LIMIT: "15",
    });

    assert.equal(config.host, "db.example.com");
    assert.equal(config.port, 3307);
    assert.equal(config.user, "cloud_user");
    assert.equal(config.password, "s3cr3t");
    assert.equal(config.database, "sms_prod");
    assert.equal(config.connectionLimit, 15);
    assert.deepEqual(config.ssl, { rejectUnauthorized: true });
  });

  it("reports healthy and unhealthy DB status on /api/health", async () => {
    const okRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.status, "ok");
    assert.equal(okBody.database, "connected");
    assert.equal(okBody.dialect, "mysql-demo-in-memory");

    mockPool.setHealthy(false);
    const downRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(downRes.status, 503);
    const downBody = await downRes.json();
    assert.equal(downBody.status, "unavailable");
    assert.equal(downBody.database, "disconnected");
  });

  it("registers and authenticates admin, then manages students and attendance", async () => {
    // 1. Register admin with wrong setup key -> 403
    const badReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "admin1",
        password: "StrongPassword123!",
        setupKey: "wrong",
      }),
    });
    assert.equal(badReg.status, 403);

    // 2. Register admin validly -> 201
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "admin1",
        password: "StrongPassword123!",
        setupKey: "test-setup-key",
      }),
    });
    assert.equal(regRes.status, 201);

    // 3. Login -> 200 with JWT
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "admin1",
        password: "StrongPassword123!",
      }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = await loginRes.json();
    assert.ok(loginBody.token);
    assert.equal(loginBody.admin.username, "admin1");

    const authHeaders = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${loginBody.token}`,
    };

    // 4. Reject unauthenticated student creation
    const unauthStudent = await fetch(`${baseUrl}/api/students`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Aarav Sharma",
        rollNumber: "KARGIL-001",
        email: "aarav@example.com",
        course: "Computer Science",
        semester: 2,
      }),
    });
    assert.equal(unauthStudent.status, 401);

    // 5. Create student -> 201
    const createRes = await fetch(`${baseUrl}/api/students`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        name: "Aarav Sharma",
        rollNumber: "KARGIL-001",
        email: "aarav@example.com",
        course: "Computer Science",
        semester: 2,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.student.rollNumber, "KARGIL-001");
    const studentId = created.student.id;

    // 6. Duplicate rollNumber -> 409
    const dupRes = await fetch(`${baseUrl}/api/students`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        name: "Another Student",
        rollNumber: "KARGIL-001",
        email: "other@example.com",
        course: "Computer Science",
        semester: 3,
      }),
    });
    assert.equal(dupRes.status, 409);

    // 7. Update student -> 200
    const updateRes = await fetch(`${baseUrl}/api/students/${studentId}`, {
      method: "PUT",
      headers: authHeaders,
      body: JSON.stringify({
        name: "Aarav Sharma Updated",
        rollNumber: "KARGIL-001",
        email: "aarav@example.com",
        course: "Data Science",
        semester: 3,
      }),
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.student.course, "Data Science");

    // 8. Mark and fetch attendance -> 200
    const markRes = await fetch(`${baseUrl}/api/attendance`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        date: "2026-12-17",
        records: [{ studentId, status: "Present" }],
      }),
    });
    assert.equal(markRes.status, 200);

    const getAttRes = await fetch(`${baseUrl}/api/attendance?date=2026-12-17`, {
      headers: authHeaders,
    });
    assert.equal(getAttRes.status, 200);
    const attRows = await getAttRes.json();
    assert.equal(attRows.length, 1);
    assert.equal(attRows[0].status, "Present");
    assert.equal(attRows[0].student.rollNumber, "KARGIL-001");

    // 9. Delete student -> 200
    const deleteRes = await fetch(`${baseUrl}/api/students/${studentId}`, {
      method: "DELETE",
      headers: authHeaders,
    });
    assert.equal(deleteRes.status, 200);

    const listRes = await fetch(`${baseUrl}/api/students`);
    const listBody = await listRes.json();
    assert.equal(listBody.length, 0);
  });
});
