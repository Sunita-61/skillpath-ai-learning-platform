# SkillPath AI — System Architecture & Workflow Documentation

## 1. High-Level System Architecture

SkillPath AI is a containerized 4-tier full-stack web platform separating presentation, transactional API logic, relational storage, and Python ML computation.

![System Architecture](diagrams/system-architecture.png)

*(Editable Mermaid source: [`docs/diagrams/system-architecture.mmd`](diagrams/system-architecture.mmd))*

### 1.1 Next.js Frontend (`frontend/`, Port `3000`)
- **Framework**: Next.js 15 (App Router) with React 19, TypeScript, and Tailwind CSS v3.4.
- **API Client (`src/lib/api.ts`)**: Shared Axios instance with a request interceptor injecting `Authorization: Bearer <jwt>` and a response interceptor clearing stale tokens on `401 Unauthorized`.
- **Auth & Role Guards**: `AuthContext` hydrates the current user via `GET /api/auth/me`; `ProtectedRoute` enforces authentication and role checks (`STUDENT`, `INSTRUCTOR`, `ADMIN`).
- **Analytics & UX**: Interactive Recharts (`BarChart`, `AreaChart`, `RadarChart`, `PieChart`) wrapped in `ResponsiveContainer`, mobile-first responsive layouts (`375px` to desktop), and Lucide React iconography.

### 1.2 NestJS Backend (`backend/`, Port `4000`)
- **Framework**: NestJS 11 modular REST API (`/api` prefix) with OpenAPI Swagger UI (`/api/docs`).
- **Security & Reliability**:
  - `ValidationPipe({ whitelist: true, transform: true })` strips unknown fields and validates DTOs.
  - Global `AllExceptionsFilter` maps Prisma error codes (`P2002` → `409`, `P2003` → `400`, `P2025` → `404`) and redacts stack traces/internals.
  - HTTP hardening headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Powered-By` disabled).
  - Fail-fast `JWT_SECRET` check in production mode (`NODE_ENV=production`).
- **Core Modules**: `AuthModule`, `UsersModule`, `CoursesModule`, `EnrollmentsModule`, `QuizzesModule`, `CertificatesModule` (PDFKit landscape A4 PDFs), `CareersModule`, `RecommendationsModule`, and `AnalyticsModule`.

### 1.3 PostgreSQL Database (`skillpath-postgres`, Port `5433` host / `5432` container)
- PostgreSQL 16 running in Docker with persistent volume `postgres_data` and `pg_isready` healthcheck.
- Enforces ACID transactions, composite unique constraints (`(userId, courseId)`, `(userId, lessonId)`, `(userId, skillId)`, `(careerPathId, skillId)`), and cascading deletes (`onDelete: Cascade`).

### 1.4 Prisma ORM (`backend/prisma/schema.prisma`)
- Prisma Client (`^6.6.0`, generated `v6.19.3`) with `native`, `linux-musl-openssl-3.0.x`, and `debian-openssl-3.0.x` binary targets for Windows local dev and Alpine/Debian Docker builds.
- Idempotent seed (`backend/prisma/seed.ts`) populates 25 skills, 5 career paths, 10 users, 12 published courses, modules, lessons, quizzes, enrollments, reviews, and certificates.

### 1.5 FastAPI AI Recommendation Microservice (`ai-service/`, Port `8000`)
- Stateless Python FastAPI service with Pydantic v2 validation, OpenAPI docs (`/docs`), and `GET /health`.
- Powered by Pandas, NumPy, and Scikit-Learn (`TfidfVectorizer`, `cosine_similarity`).
- Restricted CORS via `ALLOWED_ORIGINS` environment variable (`allow_credentials=False`).

---

## 2. Database Entity-Relationship Diagram

![Database ER Diagram](diagrams/database-er-diagram.png)

*(Editable Mermaid source: [`docs/diagrams/database-er-diagram.mmd`](diagrams/database-er-diagram.mmd))*

| Domain | Models | Key Constraints |
|---|---|---|
| **Identity & Goals** | `User`, `CareerPath`, `Skill`, `UserSkill`, `CareerSkill` | Unique `User.email`, `Skill.name`, `CareerPath.slug`, `(userId, skillId)`, `(careerPathId, skillId)` |
| **Course Catalog** | `Course`, `CourseSkill`, `Module`, `Lesson` | Unique `Course.slug`, `(courseId, skillId)`; indexed `category`, `level`, `status`; cascade delete |
| **Learning & Credentials** | `Enrollment`, `LessonProgress`, `Quiz`, `QuizQuestion`, `QuizAttempt`, `Certificate`, `Review` | Unique `(userId, courseId)` on `Enrollment`/`Certificate`/`Review`, `(userId, lessonId)` on `LessonProgress`, unique `certificateCode` |

---

## 3. Core Application Workflows

![Auth, Learning and Career Skill-Gap Workflows](diagrams/auth-and-learning-flows.png)

*(Editable Mermaid source: [`docs/diagrams/auth-and-learning-flows.mmd`](diagrams/auth-and-learning-flows.mmd))*

### 3.1 Authentication & Authorization Flow
1. User registers (`POST /api/auth/register`, role restricted to `STUDENT` or `INSTRUCTOR`) or logs in (`POST /api/auth/login`).
2. Passwords are hashed and verified with `bcryptjs` (10 rounds); JWT tokens encode `{ sub, email, role }`.
3. `JwtAuthGuard` validates the bearer token via `JwtStrategy`, reloading the live user role from PostgreSQL; `RolesGuard` enforces `@Roles(...)` permissions.
4. Ownership checks (`ensureCanManage`) verify instructors can only modify their own courses, modules, lessons, and quizzes (preventing cross-course IDOR).

### 3.2 Course Enrollment & Learning Workflow
1. Student browses/searches published courses (`GET /api/courses`) and enrolls (`POST /api/enrollments/:courseId` — unpublished courses rejected).
2. Inside `/courses/[id]/learn`, toggling lesson completion (`POST /api/enrollments/:courseId/lessons/:lessonId/toggle`) updates `LessonProgress` and recalculates `Enrollment.progressPercent`.
3. Enrolled student fetches quiz (`GET /api/quizzes/:quizId` — `correctIndex` and `explanation` stripped) and submits answers (`POST /api/quizzes/:quizId/submit`).
4. When `progressPercent === 100` AND all course quizzes are passed, `CertificatesService.checkAndAwardCourseCompletion` marks `completedAt`, upgrades `UserSkill` records (`COURSE_COMPLETED`), and issues a `Certificate` with a CSPRNG code (`SP-YYYY-XXXXXXXXXX`) downloadable as a PDF (`GET /api/certificates/:id/download`) and verifiable publicly (`GET /api/certificates/verify/:code`).

---

## 4. AI Recommendation & Career Skill-Gap Workflow

![AI Recommendation Workflow](diagrams/ai-recommendation-workflow.png)

*(Editable Mermaid source: [`docs/diagrams/ai-recommendation-workflow.mmd`](diagrams/ai-recommendation-workflow.mmd))*

### 4.1 Content-Based Filtering (TF-IDF + Cosine Similarity)
- Weighted text corpus per course repeats `skills` (3x) and `title` (2x) alongside `category`, `level`, `tags`, and descriptions.
- `TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=5000, sublinear_tf=True)` with stop-word-free fallback prevents empty-vocabulary crashes.
- Used for **Similar Courses (`/recommend/similar`)** and **Content-Based Recommendations (`/recommend/content-based`)**.

### 4.2 Collaborative Filtering (`/recommend/collaborative`)
- Interaction weight combines enrollment (`1.0`), progress (`+2.0 * progress/100`), quiz pass (`+1.0`), completion (`+0.5`), and review rating (`+2.0 * rating/5`).
- Pandas `pivot_table` constructs the user-item matrix; user-user cosine similarity predicts candidate affinity; already-enrolled courses are masked *before* `[0, 1]` normalization so candidate scores span the full range.

### 4.3 Hybrid Personalized Algorithm (`/recommend/personalized`, `/recommend/hybrid`)
- **Warm-start (with collaborative neighbors)**: `0.40 * Content + 0.35 * Collaborative + 0.15 * SkillGap + 0.10 * Popularity`
- **Cold-start (new user without neighbors)**: `0.50 * Content + 0.30 * SkillGap + 0.20 * Popularity`
- Returns normalized score breakdowns and human-readable explanation tags; NestJS falls back deterministically if FastAPI is unreachable.

### 4.4 Career Path & Skill-Gap Recommendation Workflow (`/api/careers/skill-gap`)
1. Student selects a target `CareerPath` (`POST /api/careers/select`).
2. Backend compares `UserSkill` proficiencies against `CareerSkill` requirements, classifying each skill as `ACQUIRED`, `PARTIAL`, or `MISSING` and computing weighted `readinessPercent` (`CORE` = 2x, `RECOMMENDED` = 1x).
3. Missing/partial skills are sent to FastAPI `POST /recommend/skill-gap`, which blends exact weighted skill-gap coverage (`0.75`) with semantic TF-IDF similarity (`0.25`) to rank the optimal courses for closing the learner's gaps.
