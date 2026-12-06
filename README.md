# SkillPath AI — Online Learning & Course Recommendation Platform

**SkillPath AI** is a full-stack, career-oriented Online Learning & Course Recommendation Platform built with **Next.js 15 (App Router)**, **NestJS 11**, **Prisma ORM**, **PostgreSQL 16**, **Python FastAPI + Scikit-Learn**, **Recharts**, and **Docker Compose**.

It combines structured online course delivery (video/article lessons, progress tracking, graded quizzes, and verifiable PDF certificates) with a live **Python ML recommendation microservice** powering hybrid personalized recommendations, similar-course discovery, and career skill-gap analysis.

---

## Main Features

- **Role-Based Access Control (`STUDENT`, `INSTRUCTOR`, `ADMIN`)**: JWT authentication, `bcryptjs` password hashing, protected frontend routes, and backend role/ownership guards.
- **Course Discovery & Enrollment**: Full-text search, category pills, level & skill filters, sorting (`popular`, `rating`, `newest`, `duration`), pagination, detailed syllabi, and enrolled student reviews.
- **Interactive Learning Player**: Embedded HTTPS video & reading lessons, lesson completion toggles, real-time progress calculation, and automatic skill proficiency upgrades upon course completion.
- **Quizzes & Server-Side Evaluation**: Multi-quiz course support, stripped answer keys on student GET requests, enrollment-gated quiz access/submission, auto-grading, explanations, and retakes.
- **Verifiable PDF Certificates**: Automatic eligibility check (100% lessons + all quizzes passed), CSPRNG verification codes (`SP-YYYY-XXXXXXXXXX`), landscape A4 PDF downloads (`pdfkit`), and public `/certificates/verify/:code` verification.
- **AI Course Recommendation Engine (FastAPI + Scikit-Learn)**:
  - **Content-Based Filtering** (Weighted TF-IDF + Cosine Similarity)
  - **Collaborative Filtering** (Pandas User-Item Matrix + User-User Cosine Similarity)
  - **Hybrid Personalized Recommendations** (Adaptive Warm-Start & Cold-Start blending with explainable reasons)
  - **Similar Courses** (`POST /recommend/similar`)
  - **Career Skill-Gap Optimizer** (`POST /recommend/skill-gap`)
- **Career Skill-Gap Analysis**: Select a target career goal, visualize `Acquired` / `Partial` / `Missing` competencies with Recharts Radar & Bar charts, and follow AI-recommended courses to close each gap.
- **Instructor Studio & Admin Console**: Create/edit courses, manage modules/lessons/quizzes, publish/unpublish courses, view Recharts analytics, manage user roles (with self-demotion protection), moderate courses, and monitor live AI microservice health.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3.4, Axios, Lucide React, Recharts |
| **Backend** | NestJS 11, Node.js, TypeScript, Prisma ORM (`^6.6.0`), Passport JWT, `bcryptjs`, `class-validator`, Swagger/OpenAPI, PDFKit |
| **Database** | PostgreSQL 16 (Dockerized) |
| **AI Microservice** | Python 3, FastAPI, Uvicorn, Pydantic v2, Pandas, NumPy, Scikit-Learn |
| **Testing & DevOps** | Pytest, Jest, Playwright (Chromium E2E), Docker & Docker Compose |

---

## System Requirements

- **Node.js**: v20+ (verified on Node v26.14.0) & npm 10+
- **Python**: v3.11+ (verified on Python 3.14.8 locally, Python 3.12-slim in Docker)
- **Docker & Docker Compose**: Docker Desktop / Engine v24+ (verified on Docker 29.10.1)
- **RAM / Disk**: 4 GB+ RAM recommended for PostgreSQL + Node + Python + Chromium E2E

---

## Installation Instructions

### 1. Environment Configuration
Copy the example environment templates and customize values before running (never commit `.env` files or real credentials):

```powershell
Copy-Item .env.example .env
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env.local
```

| File | Key Variables | Purpose |
|---|---|---|
| `.env` | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`, `JWT_SECRET` | Docker Compose service configuration |
| `backend/.env` | `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `AI_SERVICE_URL`, `FRONTEND_URL` | NestJS API, Prisma DB connection, JWT signing, CORS, AI service bridge |
| `frontend/.env.local` | `NEXT_PUBLIC_API_URL` | Base URL for Axios REST calls (`http://localhost:4000/api`) |
| `ai-service` (env) | `ALLOWED_ORIGINS` | Comma-separated CORS allowlist for FastAPI |

> **Security Note:** Set strong unique values for `JWT_SECRET` and `POSTGRES_PASSWORD` before any production deployment. When `NODE_ENV=production`, the NestJS backend fails fast on startup if `JWT_SECRET` is unset.

### 2. Install Dependencies (Local Development)

```powershell
# Python AI Microservice
python -m venv ai-service\.venv
& "ai-service\.venv\Scripts\pip.exe" install -r ai-service\requirements.txt

# NestJS Backend
Set-Location backend
npm install
node .\node_modules\prisma\build\index.js generate
Set-Location ..

# Next.js Frontend
Set-Location frontend
npm install
Set-Location ..

# Playwright E2E Suite (Optional — for browser testing)
Set-Location e2e
npm install
node .\node_modules\@playwright\test\cli.js install chromium
Set-Location ..
```

---

## Database Setup, Migrations & Backup / Recovery

### Start PostgreSQL & Sync Schema
```powershell
# Start PostgreSQL container (mapped to host port 5433 -> container 5432)
docker compose up -d postgres

# Validate schema, push to PostgreSQL, and run idempotent seed
Set-Location backend
node .\node_modules\prisma\build\index.js validate
node .\node_modules\prisma\build\index.js db push
node .\node_modules\tsx\dist\cli.mjs prisma/seed.ts
Set-Location ..
```

### Backup & Recovery Commands
```powershell
# Backup PostgreSQL database to a timestamped SQL dump
docker exec skillpath-postgres pg_dump -U postgres -d skillpath > skillpath_backup.sql

# Restore from backup (use only when intentionally restoring)
Get-Content skillpath_backup.sql | docker exec -i skillpath-postgres psql -U postgres -d skillpath
```

---

## Commands to Start All Services

### Option A: Docker Compose (Single Command)
```powershell
docker compose up --build
```

### Option B: Local Services (4 Terminals)
```powershell
# Terminal 0 — PostgreSQL
docker compose up -d postgres

# Terminal 1 — FastAPI AI Service (Port 8000)
Set-Location ai-service
& ".\.venv\Scripts\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --port 8000

# Terminal 2 — NestJS Backend (Port 4000)
Set-Location backend
node .\node_modules\@nestjs\cli\bin\nest.js build
node dist/main

# Terminal 3 — Next.js Frontend (Port 3000)
Set-Location frontend
node .\node_modules\next\dist\bin\next build
node .\node_modules\next\dist\bin\next start -p 3000
```

> **Windows `&` Path Note:** When the project folder name contains `&`, invoke Node binaries via `node .\node_modules\...` as shown above so Windows `cmd.exe` shims do not split the path on `&`.

---

## Application URLs

| Service | Local URL |
|---|---|
| **Frontend Web App** | http://localhost:3000 |
| **Backend REST API** | http://localhost:4000/api |
| **Backend Swagger Docs** | http://localhost:4000/api/docs |
| **AI Microservice Health** | http://localhost:8000/health |
| **AI Microservice OpenAPI Docs** | http://localhost:8000/docs |
| **PostgreSQL (Host)** | `localhost:5433` (container port `5432`) |

### Seeded Demo Accounts
Use the one-click quick-fill buttons on `http://localhost:3000/login` (default seeded demo accounts):
- **Student**: `alex.student@skillpath.ai`
- **Instructor**: `sarah.chen@skillpath.ai`
- **Admin**: `admin@skillpath.ai`

---

## Test Execution Instructions

```powershell
# 1. FastAPI AI Microservice Unit & Integration Tests (Pytest)
Set-Location ai-service
& ".\.venv\Scripts\python.exe" -m pytest -v

# 2. NestJS Backend Build & Unit/Security Tests (Jest)
Set-Location backend
node .\node_modules\@nestjs\cli\bin\nest.js build
node .\node_modules\jest\bin\jest.js --verbose

# 3. Next.js Frontend Production Build Check
Set-Location frontend
node .\node_modules\next\dist\bin\next build

# 4. Playwright Chromium E2E Browser Suite (requires services running)
Set-Location e2e
node .\node_modules\@playwright\test\cli.js test --reporter=list
```

---

## Project Folder Structure

```text
.
├── docker-compose.yml                      # PostgreSQL, AI Service, Backend, Frontend orchestration
├── .env.example                            # Shared environment variable template
├── .gitignore
├── README.md                               # Project guide & setup instructions
├── FINAL_PROJECT_AUDIT.md                  # Security, architecture & code audit report
├── E2E_TEST_REPORT.md                      # Playwright Chromium E2E & full-stack verification report
├── FINAL_QA_REPORT.md                      # Consolidated QA & deployment-readiness report
├── SkillPath_AI_Project_Presentation.pptx  # 20-slide academic presentation
├── docs/
│   ├── ARCHITECTURE.md                     # System architecture, ER model & ML workflows
│   ├── API.md                              # REST & FastAPI endpoint reference
│   ├── DEMO_GUIDE.md                       # Step-by-step live demonstration script
│   ├── diagrams/                           # Mermaid (.mmd) & high-res PNG (.png) architecture/ER diagrams
│   └── screenshots/                        # 13 curated screenshots for docs & presentation
├── ai-service/                             # Python FastAPI + Scikit-Learn ML microservice
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/                                # main.py, recommender.py, schemas.py
│   └── tests/                              # test_recommender.py (10 Pytest tests)
├── backend/                                # NestJS 11 + Prisma ORM + PostgreSQL API
│   ├── Dockerfile
│   ├── prisma/                             # schema.prisma (16 models), seed.ts
│   └── src/                                # auth, users, courses, enrollments, quizzes, certificates, careers, recommendations, analytics, common/filters
├── frontend/                               # Next.js 15 App Router + Tailwind + Recharts
│   ├── Dockerfile
│   └── src/                                # app/ (14 routes), components/, context/, lib/, types/
└── e2e/                                    # Playwright Chromium E2E test suite
    ├── playwright.config.ts
    ├── tests/skillpath.e2e.spec.ts         # 9 end-to-end browser suites
    └── screenshots/                        # 17 raw Playwright test screenshots
```

---

## Documentation & Submission Deliverables

- [Architecture & Workflows (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md)
- [API Reference (`docs/API.md`)](docs/API.md)
- [Live Demonstration Guide (`docs/DEMO_GUIDE.md`)](docs/DEMO_GUIDE.md)
- [Final Security & Project Audit (`FINAL_PROJECT_AUDIT.md`)](FINAL_PROJECT_AUDIT.md)
- [End-to-End Browser Test Report (`E2E_TEST_REPORT.md`)](E2E_TEST_REPORT.md)
- [Final QA Report (`FINAL_QA_REPORT.md`)](FINAL_QA_REPORT.md)
- [Curated Screenshots Index (`docs/screenshots/README.md`)](docs/screenshots/README.md)
- Academic Presentation: `SkillPath_AI_Project_Presentation.pptx`
