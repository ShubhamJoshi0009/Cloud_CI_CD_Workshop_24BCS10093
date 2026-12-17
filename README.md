# Student Management System (MySQL + CI/CD + Cloud Ready)

A full-stack, containerized, cloud-ready Student & Attendance Management System powered by **React + Vite**, **Node.js + Express**, and **MySQL 8**, complete with pre-loaded dummy data, automated tests, a local in-memory preview mode, and a GitHub Actions CI/CD pipeline.

## Stack

- **Frontend:** React 18 + Vite + Nginx (API reverse proxy, gzip, SPA fallback, dynamic `${PORT}`, `/healthz` health endpoint)
- **Backend:** Node.js 22 + Express + `mysql2/promise` + Helmet + CORS + JWT (`bcryptjs`, `jsonwebtoken`)
- **Database:** MySQL 8.4 (`admins`, `students`, `attendance` tables with foreign keys & indexes)
- **Containers:** Docker + Docker Compose (`compose.yaml`, non-root Node images, container `HEALTHCHECK`s)
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`) with frontend build, unit/API tests, live MySQL 8.4 integration tests, Docker build/push to GHCR, and optional cloud deploy webhooks
- **Cloud Ready:** Supports `MYSQL_URL` / `DATABASE_URL` or `DB_*` variables, TLS/SSL (`DB_SSL=true`, `DB_SSL_CA`), `trust proxy`, retry/backoff on DB startup, graceful `SIGTERM`/`SIGINT` shutdown, `/api/health` & `/api/health/live` probes, and `render.yaml` Blueprint

## Features

- **Dashboard:** Total students, courses, semesters, course/semester distribution bars, and recent student records
- **Student Management:** Create, edit, search, and delete students with server-side validation and duplicate-key (`409`) handling
- **Daily Attendance:** Mark (`Present` / `Absent`), bulk-mark, save (transactional upsert), and review attendance by date
- **Admin Authentication:** JWT login, session check (`/api/auth/me`), and setup-key protected admin registration (`ADMIN_SETUP_KEY`) via the UI or API
- **Automatic Schema & Dummy Data:** Automatically creates MySQL tables and seeds 10 sample students, 2 days of sample attendance records, and a default demo admin when the database is empty

## Default Demo Credentials & Seeded Dummy Data

When `SEED_DEMO_DATA=true` (default) and the tables are empty, startup seeds:

- **Default Admin:** `admin` / `Admin@123456` (overridable via `DEFAULT_ADMIN_USERNAME` and `DEFAULT_ADMIN_PASSWORD`)
- **Sample Students (10 records):** `Aarav Sharma` (`KARGIL-001`) through `Vikramaditya Joshi` (`KARGIL-010`) across Computer Science, Information Technology, Data Science, Electronics & Communication, and Mechanical Engineering (semesters 1–6)
- **Sample Attendance:** Pre-populated attendance records for today and yesterday

> **Security Note:** Set `SEED_DEMO_DATA=false` or change `DEFAULT_ADMIN_USERNAME`, `DEFAULT_ADMIN_PASSWORD`, `JWT_SECRET`, and `ADMIN_SETUP_KEY` before deploying publicly.

## Quick Start Options

### Option 1: Docker Compose (Full Stack + MySQL 8.4)

```bash
docker compose up --build
```

Services:
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000` (health check: `/api/health`)
- **MySQL 8.4:** `localhost:3306` (`student_management`, initialized with `backend/db/init.sql`)

### Option 2: Local Demo Mode (No MySQL or Docker Required)

For quick local UI/API previews when MySQL or Docker is unavailable, the backend supports an opt-in in-memory MySQL-compatible pool (`backend/src/config/demoPool.js`). This mode is strictly disabled when `NODE_ENV=production`.

**Terminal 1 — Backend (PowerShell):**
```powershell
cd backend
npm install
$env:USE_IN_MEMORY_DEMO="true"
$env:SEED_DEMO_DATA="true"
node src/server.js
```

**Terminal 1 — Backend (macOS/Linux bash):**
```bash
cd backend
npm install
USE_IN_MEMORY_DEMO=true SEED_DEMO_DATA=true node src/server.js
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` and log in with `admin` / `Admin@123456`.

### Option 3: Manual Development with Local or Remote MySQL 8+

#### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run seed   # Optional: manually initialize schema & seed dummy data
npm run dev
```

Configure `backend/.env` with `MYSQL_URL` (or `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`), `JWT_SECRET`, and `ADMIN_SETUP_KEY`.

#### 2. Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000`.

## Running Tests & Builds

### Backend
```bash
cd backend
npm run check   # Syntax check (node --check src/server.js)
npm test        # Runs unit/API tests against demoPool
```

To also run the live MySQL integration test (`backend/tests/mysql.integration.test.js`) against a running MySQL instance:
```bash
MYSQL_INTEGRATION_TEST=true DB_HOST=127.0.0.1 DB_PORT=3306 DB_USER=sms_user DB_PASSWORD=sms_password DB_NAME=student_management npm test
```

### Frontend
```bash
cd frontend
npm run build   # Builds production bundle into frontend/dist
```

## Environment Variables

### Backend (`backend/.env.example`)
| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | HTTP server port |
| `NODE_ENV` | `development` | Runtime environment (`production` disables `USE_IN_MEMORY_DEMO`) |
| `CORS_ORIGIN` | `*` (reflects origin) | Comma-separated allowed CORS origins |
| `MYSQL_URL` / `DATABASE_URL` | — | Full MySQL URI (`mysql://user:pass@host:port/db?ssl-mode=REQUIRED`) |
| `DB_HOST` | `localhost` | MySQL host (used when `MYSQL_URL` is unset) |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `root` | MySQL user |
| `DB_PASSWORD` | `""` | MySQL password |
| `DB_NAME` | `student_management` | MySQL database name |
| `DB_CONNECTION_LIMIT` | `10` | `mysql2` pool connection limit |
| `DB_SSL` | `false` | Set `true` to enable TLS for managed cloud MySQL |
| `DB_SSL_REJECT_UNAUTHORIZED` | `true` | Set `false` only if using self-signed certs |
| `DB_SSL_CA` | — | Optional CA certificate path or PEM content |
| `DB_CONNECT_RETRIES` | `12` | Startup connection retry count |
| `DB_CONNECT_RETRY_DELAY_MS` | `2000` | Delay between startup DB connection retries |
| `JWT_SECRET` | **Required** | Secret used to sign/verify admin JWTs |
| `JWT_EXPIRES_IN` | `2h` | JWT expiration window |
| `ADMIN_SETUP_KEY` | **Required** for `/api/auth/register` | Setup key required to register new admins |
| `SEED_DEMO_DATA` | `true` | Seeds dummy admin, students, and attendance when tables are empty |
| `DEFAULT_ADMIN_USERNAME` | `admin` | Username for seeded initial admin |
| `DEFAULT_ADMIN_PASSWORD` | `Admin@123456` | Password for seeded initial admin |
| `USE_IN_MEMORY_DEMO` | `false` | Set `true` for local preview without MySQL (non-production only) |

### Frontend (`frontend/.env.example`)
| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `/api` | Build-time API base URL |
| `BACKEND_URL` | `http://backend:5000` | Runtime Nginx upstream URL for `/api/` proxy in Docker |
| `PORT` | `80` | Runtime Nginx listen port in Docker/cloud containers |

## Cloud Deployment

### Managed MySQL (AWS RDS, Google Cloud SQL, Aiven, Railway, DigitalOcean)
Configure `MYSQL_URL` (for example `mysql://user:pass@host:3306/student_management?ssl-mode=REQUIRED`) or individual `DB_*` variables with `DB_SSL=true`.

### Render (`render.yaml` Blueprint)
1. Provision a managed MySQL database.
2. Deploy using [render.yaml](render.yaml) (or create two Docker web services):
   - **Backend:** Root directory `backend`, health check `/api/health`, set `MYSQL_URL`, `DB_SSL=true`, `CORS_ORIGIN`, `JWT_SECRET`, and `ADMIN_SETUP_KEY`.
   - **Frontend:** Root directory `frontend`, health check `/healthz`, set `PORT=10000` and `BACKEND_URL` to your backend HTTPS origin (without trailing slash).

## CI/CD Pipeline (`.github/workflows/ci.yml`)

Triggered on pushes and pull requests to `main`:
1. **`frontend-ci`:** Installs frontend dependencies (`npm ci`) and builds the production Vite bundle (`npm run build`).
2. **`backend-ci`:** Starts a `mysql:8.4` service container, runs syntax checks (`npm run check`), and executes unit/API tests plus live MySQL integration tests (`npm test`).
3. **`docker-build-and-push`:** Validates `compose.yaml` (`docker compose config -q`), builds `backend/Dockerfile` and `frontend/Dockerfile`, and pushes tagged images (`:latest` and `:<sha>`) to **GitHub Container Registry (`ghcr.io`)** on pushes to `main`.
4. **`deploy-cloud`:** Triggers optional `RENDER_BACKEND_DEPLOY_HOOK` and `RENDER_FRONTEND_DEPLOY_HOOK` repository secrets on pushes to `main`.

## API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | Public | API and database readiness status (`200` / `503`) |
| GET | `/api/health/live` | Public | Lightweight liveness probe |
| POST | `/api/auth/register` | Setup Key | Register admin using `ADMIN_SETUP_KEY` |
| POST | `/api/auth/login` | Public | Authenticate admin and receive JWT |
| GET | `/api/auth/me` | Admin JWT | Get current authenticated admin |
| GET | `/api/students` | Public | List students (supports `?search=&course=&semester=`) |
| GET | `/api/students/:id` | Public | Get one student by numeric ID |
| POST | `/api/students` | Admin JWT | Create a student |
| PUT | `/api/students/:id` | Admin JWT | Update a student |
| DELETE | `/api/students/:id` | Admin JWT | Delete a student |
| GET | `/api/attendance?date=YYYY-MM-DD` | Admin JWT | Get attendance records for a date |
| POST | `/api/attendance` | Admin JWT | Mark/upsert attendance for a date |

## Project Structure

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml
├── backend/
│   ├── db/
│   │   └── init.sql
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   ├── demoPool.js
│   │   │   ├── initDb.js
│   │   │   ├── seed.js
│   │   │   └── seedCli.js
│   │   ├── controllers/
│   │   │   ├── attendanceController.js
│   │   │   ├── authController.js
│   │   │   └── studentController.js
│   │   ├── middleware/
│   │   │   └── authMiddleware.js
│   │   ├── models/
│   │   │   ├── Admin.js
│   │   │   ├── Attendance.js
│   │   │   └── Student.js
│   │   ├── routes/
│   │   │   ├── attendanceRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   └── studentRoutes.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── api.test.js
│   │   └── mysql.integration.test.js
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   └── vite.config.js
├── .dockerignore
├── .gitignore
├── compose.yaml
├── Dockerfile
├── render.yaml
└── README.md
```
