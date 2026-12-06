# SkillPath AI — Step-by-Step Live Demonstration Guide

This guide walks through a complete, reliable live demonstration of **SkillPath AI** covering all four tiers (PostgreSQL, FastAPI AI Microservice, NestJS Backend, Next.js Frontend) and all three user roles (**Student**, **Instructor**, **Admin**).

---

## 1. Local Service URLs

| Service | URL |
|---|---|
| **Frontend Web App (Next.js)** | http://localhost:3000 |
| **Backend REST API (NestJS)** | http://localhost:4000/api |
| **Backend Swagger UI** | http://localhost:4000/api/docs |
| **FastAPI AI Health** | http://localhost:8000/health |
| **FastAPI AI OpenAPI Docs** | http://localhost:8000/docs |
| **PostgreSQL Database (Host)** | `localhost:5433` (`skillpath-postgres`) |

---

## 2. Starting All Services (4 Steps)

Run from the project root directory (`c:\Diploma Course\FULL Stack\FULL Stack 2.Online Learning & Course Recommendation Platform`):

### Step 1: Start PostgreSQL (Docker)
```powershell
docker compose up -d postgres
```
Confirm container status is `healthy`:
```powershell
docker ps --filter "name=skillpath-postgres"
```

### Step 2: Start the FastAPI AI Recommendation Service (Terminal 1)
```powershell
Set-Location ai-service
& ".\.venv\Scripts\python.exe" -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Verify: Open `http://localhost:8000/health` → expects `{"status":"ok", ...}`.

### Step 3: Start the NestJS Backend API (Terminal 2)
```powershell
Set-Location backend
node dist/main
```
*(If running for the first time after a fresh setup, run `node .\node_modules\prisma\build\index.js db push` and `node .\node_modules\tsx\dist\cli.mjs prisma/seed.ts` once before starting.)*  
Verify: Open `http://localhost:4000/api/docs` → Swagger UI loads.

### Step 4: Start the Next.js Frontend (Terminal 3)
```powershell
Set-Location frontend
node .\node_modules\next\dist\bin\next start -p 3000
```
Verify: Open `http://localhost:3000` → SkillPath AI Landing Page loads.

---

## 3. Live Demonstration Script

### Part A — Student Experience (Steps 5–9)

#### Step 5: Log in as Student
1. Open `http://localhost:3000` and briefly show the Hero search, Popular Courses, and Career Tracks.
2. Click **Log in** (`/login`).
3. Click the **Student (Alex)** quick-fill button (`alex.student@skillpath.ai`) and click **Sign In**.
4. You are redirected to **Student Dashboard (`/dashboard`)**.

#### Step 6: Demonstrate AI Recommendations & Career Skill-Gap Analysis
1. On `/dashboard`, point out:
   - KPI summary cards & **Continue Learning** progress bars.
   - **AI-Powered Recommendations** showing the live `Python ML: hybrid-tfidf-collaborative-skillgap` badge, match score %, component breakdown (`Content`, `Collab`, `Skill-Gap`), and explainable reason tags.
   - Click the **Content (TF-IDF)** tab and **Collaborative** tab to demonstrate live switching between ML algorithms.
   - Scroll down to show Recharts **Average Progress by Category** and **Recent Quiz Performance** charts.
2. Click **Career & Skills** (`/career`) in the Navbar:
   - Show the **Full-Stack Software Engineer** readiness meter, **Recharts RadarChart** & **BarChart** comparing Current vs. Required skill proficiency, and color-coded `Acquired` / `Level Up` / `Missing` badges.
   - Scroll to **Recommended Courses to Close Your Skill Gaps** showing exact missing skills each course covers.
   - Click **Cloud & DevOps Architect** to demonstrate live recalculation, then click **Full-Stack Software Engineer** to restore.

#### Step 7: Search and Enroll in a Course
1. Click **Explore** (`/courses`).
2. Search `"Docker"` or filter by **Cloud & DevOps** category.
3. Open **Docker, Kubernetes & CI/CD for Production** (`/courses/[id]`).
4. Highlight the syllabus, skills gained, reviews, and the **Similar Courses (AI TF-IDF Match)** section at the bottom.
5. Click **Enroll Now** (or **Continue Learning** if already enrolled) to open the Course Player (`/courses/[id]/learn`).

#### Step 8: Complete Lessons and a Quiz
1. In the Course Player, click through lessons in the right-hand **Course Content** sidebar and click **Mark Lesson Complete** until progress reaches **100%**.
2. Switch to the **Course Quiz** tab, select answers, and click **Submit Quiz Answers**.
3. Show the instant server-graded pass/fail banner, percentage score, and per-question explanations (demonstrate **Retake Quiz** if needed).

#### Step 9: Generate, Download, and Verify a Certificate
1. Switch to the **Certificate** tab (or open **Certificates** in the Navbar `/certificates`).
2. Show the **Verified Completion Certificate** card with its unique verification code (e.g., `SP-2026-ALEX01`).
3. Click **Download PDF** to download the generated landscape A4 PDF certificate.
4. Click **Public Verification** (or enter `SP-2026-ALEX01` in the verification lookup bar) to show `/certificates/verify/SP-2026-ALEX01` displaying **Authentic Certificate Verified**.
5. Click **Sign out**.

---

### Part B — Instructor Experience (Steps 10–11)

#### Step 10: Log in as Instructor
1. Go to `/login`, click **Instructor (Dr. Sarah)** (`sarah.chen@skillpath.ai`), and click **Sign In**.
2. You are redirected to **Instructor Studio (`/instructor`)**.

#### Step 11: Demonstrate Course Management & Analytics
1. Review the Instructor KPIs and **My Courses** list.
2. Click **Create Course**, fill in a demo title/description/skills/module/lesson, and click **Create & Publish Course**.
3. On the newly created course card:
   - Click **Edit** to update course metadata.
   - Click **Manage Content** to add a new module and lesson (and show remove/delete controls).
   - Click **Add Quiz** to attach a graded question.
   - Click **Unpublish / Publish** to demonstrate lifecycle moderation.
4. Click the **Analytics** tab to display the Recharts **Enrollments & Completion Rate by Course** chart.
5. *(Optional cleanup)* Delete the temporary demo course via **Delete** and click **Sign out**.

---

### Part C — Admin Experience (Steps 12–13)

#### Step 12: Log in as Admin
1. Go to `/login`, click **Admin (Jordan)** (`admin@skillpath.ai`), and click **Sign In**.
2. You are redirected to **Admin Analytics & Console (`/admin`)**.

#### Step 13: Demonstrate Platform Administration
1. Highlight the **AI Microservice: ONLINE** live health badge and platform KPIs.
2. Show the Recharts **Enrollments by Category** bar chart and **Users by Role** pie chart.
3. Scroll to **User Management** (point out role management and admin self-demotion protection) and **Course Moderation** (`PUBLISHED` / `DRAFT` / `ARCHIVED`).
4. Optionally open `http://localhost:4000/api/docs` (Swagger UI) and `http://localhost:8000/docs` (FastAPI OpenAPI) to show live API documentation.

---

## 4. Troubleshooting

| Symptom | Cause & Quick Fix |
|---|---|
| Port `5432` conflict when starting PostgreSQL | `docker-compose.yml` maps PostgreSQL to host port **`5433`** by default (`POSTGRES_PORT:-5433`). Ensure `backend/.env` points to `localhost:5433`. |
| Windows `'Course' is not recognized` when running `npx` / `npm run` | The workspace folder contains `&`. Invoke Node CLIs directly via `node .\node_modules\...` (see Step 3 & 4 above). |
| AI Recommendations show `Fallback Engine` badge | FastAPI on port `8000` is not running. Start Terminal 1 (`uvicorn app.main:app --port 8000`) and refresh `/dashboard`. |
| Frontend shows network error on login | Confirm NestJS backend is running on port `4000` and `frontend/.env.local` has `NEXT_PUBLIC_API_URL=http://localhost:4000/api`. |
| Docker Desktop not running | Launch Docker Desktop, wait until engine is ready, then run `docker compose up -d postgres`. |
