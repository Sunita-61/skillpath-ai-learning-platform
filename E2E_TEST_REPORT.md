# End-to-End Browser Test Report — SkillPath AI

**Test Date:** December 7, 2026  
**Browser & Runner:** Playwright (`@playwright/test`) driving headless **Chromium 159.0.8154.6**  
**Test Suite:** `e2e/tests/skillpath.e2e.spec.ts` (expanded from 5 baseline suites to **9 comprehensive E2E suites**)  
**Baseline Run:** `5 passed, 0 failed, 0 skipped (23.5s)`  
**Final Expanded E2E Run:** **`9 passed, 0 failed, 0 skipped (29.9s)`** — 0 uncaught page errors, 0 HTTP 5xx server errors, 0 unexpected console errors, 0 horizontal layout overflows across desktop (`1280x800`) and mobile (`375x812`), **17 screenshots captured**.

---

## Consolidated Full-Stack Verification Summary

| Layer / Suite | Command Executed | Passed | Failed | Skipped | Duration |
|---|---|---:|---:|---:|---|
| **Playwright Chromium E2E** | `node .\node_modules\@playwright\test\cli.js test --reporter=list` | **9** | **0** | **0** | `29.9s` |
| **Next.js Frontend Production Build** | `node .\node_modules\next\dist\bin\next build` | **14 routes** | **0** | **0** | `6.5s` |
| **NestJS Backend Build & Jest** | `node .\node_modules\@nestjs\cli\bin\nest.js build` + `jest --verbose` | **18** (`6/6` suites) | **0** | **0** | `6.77s` |
| **FastAPI AI-Service Pytest** | `ai-service\.venv\Scripts\python.exe -m pytest -v` | **10** | **0** | **0** | `2.01s` |

---

## 1. Test Environment

| Service | URL / Address | Verified Status |
|---|---|---|
| Next.js 15 Frontend | `http://localhost:3000` | Running (`next start -p 3000`) |
| NestJS 11 Backend API | `http://localhost:4000/api` | Running (`node dist/main`) + Swagger (`/api/docs`) |
| Python FastAPI AI Service | `http://localhost:8000` | Running (`uvicorn`) + OpenAPI (`/docs`) |
| PostgreSQL 16 (Docker) | `localhost:5433` | Running (`skillpath-postgres`, preserved without reset) |

---

## 2. Coverage Audit: Baseline vs. Newly Added Tests

- **Baseline Suite (Tests 1–5)**: Public landing desktop/mobile, invalid & valid student login/logout, dashboard AI Hybrid/Content/Collaborative tabs & Recharts, career goal switching & skill-gap recommendations, registration, course search, detail + Similar Courses, enroll, 4 lessons -> `100%`, quiz pass, PDF download & public verification, Instructor create/edit/add module/add lesson/add quiz/unpublish/analytics/cleanup, Admin analytics/AI health/self-demotion block/course moderation/Swagger & FastAPI docs, role redirects.
- **Newly Added Coverage (Tests 6–9)**:
  - **Test 6 (`2.1s`)**: Unauthenticated route guards (`/dashboard`, `/career`, `/certificates`, `/profile`, `/instructor`, `/admin` -> `/login`), Catalog category pill + level/sort filters + `Reset filters` + pagination (`Next`/`Previous`), and invalid certificate lookup (`/certificates/verify/SP-INVALID-9999` -> `Certificate Not Found`).
  - **Test 7 (`3.7s`)**: Unenrolled `/courses/[id]/learn` error card & enroll CTA, Student Profile bio & Skills proficiency editor persistence across reload (`/profile`), enrolled Course Review submission (`POST /api/courses/:id/reviews`), Quiz fail + explanations + `Retake Quiz` pass flow, and Certificate ineligibility check before 100% lesson completion.
  - **Test 8 (`2.1s`)**: Instructor deleting a lesson (`Remove`) and deleting a module (`Delete Module`) in `Manage Content` modal + Mobile (`375x812`) responsiveness on `/instructor` and `/profile`.
  - **Test 9 (`2.1s`)**: Admin duplicate skill error validation (`TypeScript` -> `Skill already exists`), non-self user role update & restore (`chloe.wright@skillpath.ai`: `STUDENT` -> `INSTRUCTOR` -> `STUDENT` with reload verification), and Mobile (`375x812`) responsiveness on `/admin` and `/certificates`.

---

## 3. Detailed E2E Test Results Matrix

### Student Workflows

| ID | Test Case | Expected Result | Actual Observed Result | Status |
|---|---|---|---|---|
| **ST-01** | Invalid login credentials error handling (`/login`) | API returns `401`, UI displays error toast without navigating | Toast `"Invalid email or password"` rendered; remained on `/login` | **PASS** |
| **ST-02** | Student login & logout (`alex.student@skillpath.ai`) | Redirects to `/dashboard`, displays personalized header; Sign out returns to logged-out Navbar | Redirected to `/dashboard` (`Welcome back, Alex`); Sign out restored `Log in` link | **PASS** |
| **ST-03** | New student registration (`/register`) | Creates account, issues JWT, redirects to `/dashboard` | Registered timestamped students (`E2E Learner`, `E2E Profile Tester`), redirected to `/dashboard` | **PASS** |
| **ST-04** | Browse, search, filter, sort & paginate courses (`/courses`) | Search `"Docker"`, category pill, level/sort dropdowns, `Reset filters`, and pagination work cleanly | Verified `Page 1 of 2` <-> `Page 2 of 2`, `AI & Machine Learning` + `ADVANCED` filter, `rating` sort, and `Docker` search | **PASS** |
| **ST-05** | View course details & Similar Courses (`/courses/[id]`) | Syllabus, skills, reviews, and AI Similar Courses render | Displayed full syllabus, skills gained, reviews, and `Similar Courses (AI TF-IDF Match)` cards | **PASS** |
| **ST-06** | Personalized AI recommendations (`/dashboard`) | Hybrid, Content (TF-IDF), and Collaborative tabs load live from Python ML service | All 3 tabs returned HTTP `200` with live badges: `Python ML: hybrid-tfidf-collaborative-skillgap`, `content-based-tfidf-cosine`, and `user-item-collaborative-filtering` | **PASS** |
| **ST-07** | Select career goal & skill-gap recommendations (`/career`) | Readiness %, Recharts Radar & Bar charts, missing skills, and AI courses update on goal switch | Loaded `Full-Stack Software Engineer` (`career-skill-gap-tfidf-coverage`); switched to `Cloud & DevOps Architect` and restored back to `Full-Stack Software Engineer` | **PASS** |
| **ST-08** | Profile & Skills proficiency editor (`/profile`) | Updated bio and skill proficiency persist after page reload | Updated bio and Docker proficiency (`4/5`), saved with toast confirmation, verified persistence after reload | **PASS** |
| **ST-09** | Unenrolled player guard & Course enrollment (`Enroll Now`) | Direct `/learn` access before enrolling shows error card; `Enroll Now` opens player | Unenrolled `/learn` showed `Unable to Open Course Player` + `View Course Details & Enroll`; enrolling opened `/courses/[id]/learn` | **PASS** |
| **ST-10** | Watch lessons, track progress & submit course review | Completing all 4 lessons updates progress to `100%`; enrolled review renders on detail page | Completed all 4 lessons (`100%` progress); submitted 5-star review (`Review submitted!`) and verified it rendered in Student Reviews | **PASS** |
| **ST-11** | Quiz fail + retake + pass & Certificate generation/PDF/verification | Wrong answers show fail banner & explanations; `Retake Quiz` passes; incomplete course blocks claim; completed course issues PDF certificate & verifies publicly | Verified `Keep Practicing — Try Again`, explanations, `Retake Quiz` -> `Congratulations! You Passed`, ineligibility toast before 100% lessons, `.pdf` download (`SkillPath-Certificate-SP-2026-*.pdf`), valid lookup (`SP-2026-ALEX01`), and invalid lookup (`SP-INVALID-9999` -> `Certificate Not Found`) | **PASS** |

### Instructor Workflows

| ID | Test Case | Expected Result | Actual Observed Result | Status |
|---|---|---|---|---|
| **IN-01** | Instructor login (`sarah.chen@skillpath.ai`) | Redirects to `/instructor` showing KPIs and authored courses | Redirected to `/instructor` (`Instructor Studio`), loaded KPIs and My Courses list | **PASS** |
| **IN-02** | Create & edit course | New course created, then edited via Edit Course modal with persisted title update | Created timestamped course, edited title via `Edit` modal, updated title persisted | **PASS** |
| **IN-03** | Add & delete modules and lessons | `Manage Content` modal adds and removes modules and lessons cleanly | Added Module 2 & Lesson, then tested `Remove` lesson (`Lesson removed`) and `Delete Module` (`Module removed`) | **PASS** |
| **IN-04** | Manage course content (Add Quiz, Unpublish, Delete cleanup) | Quiz added, status toggled `PUBLISHED -> DRAFT`, temporary test course deleted cleanly | Added quiz (`Quiz added to course!`), toggled to `DRAFT`, deleted only temporary E2E courses | **PASS** |
| **IN-05** | Instructor enrollments & analytics (`Analytics` tab) | Recharts bar chart renders enrollments and completion rates | `Enrollments & Completion Rate by Course` and `.recharts-responsive-container` rendered cleanly | **PASS** |

### Admin Workflows

| ID | Test Case | Expected Result | Actual Observed Result | Status |
|---|---|---|---|---|
| **AD-01** | Admin login (`admin@skillpath.ai`) | Redirects to `/admin` displaying Admin Analytics & Console | Redirected to `/admin`, loaded platform KPIs | **PASS** |
| **AD-02** | Platform analytics & live AI service status | Recharts `Enrollments by Category` & `Users by Role` render; AI status badge shows `ONLINE` | `AI Microservice: ONLINE` badge visible; Recharts containers rendered cleanly | **PASS** |
| **AD-03** | User role management, self-demotion block & duplicate skill check | Non-self role update persists & restores; self-demotion blocked (`400`); duplicate skill rejected (`409`) | Updated `chloe.wright@skillpath.ai` `STUDENT -> INSTRUCTOR -> STUDENT` across reloads; self-demotion showed error toast & stayed `ADMIN`; duplicate `TypeScript` showed `Skill already exists` | **PASS** |
| **AD-04** | Course moderation & administrative permissions | Status dropdown updates & restores; unauthenticated -> `/login`; Student/Instructor -> `/dashboard` | Toggled course `PUBLISHED -> DRAFT -> PUBLISHED`; all 6 protected routes redirected unauthenticated users to `/login`; Student & Instructor blocked from `/admin` | **PASS** |

### Cross-Cutting Quality & Responsiveness Checks

| ID | Test Case | Expected Result | Actual Observed Result | Status |
|---|---|---|---|---|
| **XC-01** | Desktop (`1280x800`) & Mobile (`375x812`) responsive design | Zero horizontal overflow (`scrollWidth <= innerWidth`), working mobile hamburger menu | Verified on `/`, `/courses`, `/dashboard`, `/career`, `/profile`, `/certificates`, `/instructor`, `/admin`; mobile hamburger menu worked; 0 overflow on all 8 pages | **PASS** |
| **XC-02** | Frontend -> Backend -> AI Service live integration | Real HTTP `200` responses across Next.js, NestJS, PostgreSQL, and FastAPI | Verified live across all 5 AI modes, catalog, profile, reviews, enrollment, quiz grading, PDF download, and analytics | **PASS** |
| **XC-03** | API documentation reachability in browser | Swagger UI (`/api/docs`) and FastAPI OpenAPI (`/docs`) render cleanly | Both `http://localhost:4000/api/docs` and `http://localhost:8000/docs` loaded cleanly in Chromium | **PASS** |
| **XC-04** | Browser console errors & uncaught exceptions | 0 `pageerror`, 0 HTTP `5xx`, 0 unexpected `console.error` | 0 `pageerror` and 0 `5xx` across all 9 suites; 0 console errors on Tests 1, 3, 4, 6, and 8 (Tests 2, 5, 7, 9 include intentional negative `400`/`401`/`404`/`409` assertions) | **PASS** |

---

## 4. Issues Found & Fixes Applied During E2E Testing

1. **Missing Instructor UI Controls for Editing Existing Courses & Adding Modules/Lessons** (`frontend/src/app/instructor/page.tsx`)
   - **Impact:** Instructors could create courses and add quizzes, but could not edit existing courses or add/remove modules and lessons from the UI despite backend endpoints existing.
   - **Fix Applied & Verified:** Added `Edit` and `Manage Content` modals wired to `coursesApi.update`, `addModule`, `deleteModule`, `addLesson`, and `deleteLesson`; verified in Tests 4 and 8.

2. **Spurious `403 Forbidden` Console Errors on Unauthorized Route Redirects** (`frontend/src/app/admin/page.tsx`, `frontend/src/app/instructor/page.tsx`)
   - **Impact:** `useEffect` fired privileged API calls before `ProtectedRoute` redirected unauthorized roles.
   - **Fix Applied & Verified:** Guarded `useEffect` by `user?.role` (`ADMIN` / `INSTRUCTOR`); verified 0 console errors in Tests 4 and 8.

3. **Unhandled `401` Promise Rejection (`pageerror`) on Unauthenticated `/certificates` and `/career` Visits** (`frontend/src/app/certificates/page.tsx`, `frontend/src/app/career/page.tsx`)
   - **Found in:** Initial run of newly added Test 6 (`pageerror: "Request failed with status code 401"`).
   - **Impact:** Visiting `/certificates` or `/career` while logged out triggered API calls before `ProtectedRoute` redirected to `/login`, and `certificatesApi.my()` lacked `.catch(...)`, throwing an uncaught rejection in the browser.
   - **Fix Applied & Verified:** Guarded `useEffect` in both `certificates/page.tsx` and `career/page.tsx` with `if (!user) return;` (via `useAuth()`) and added `.catch(() => setCertificates([]))`. Rebuilt Next.js, restarted the frontend server, and confirmed Test 6 passed with **0 page errors and 0 console errors**.

---

## 5. Captured Screenshots (`e2e/screenshots/`)

1. `01-landing-desktop.png` — Landing page (`1280x800`)
2. `02-landing-mobile.png` — Landing page mobile (`375x812`)
3. `03-student-dashboard.png` — Student Dashboard with AI Recommendations & Recharts
4. `04-career-skill-gap.png` — Career Skill-Gap Analyzer with Radar & Bar charts
5. `05-certificate-verify.png` — Public Certificate Verification (`SP-2026-ALEX01`)
6. `06-dashboard-mobile.png` — Student Dashboard mobile (`375x812`)
7. `07-courses-catalog.png` — Explore Courses catalog (`Docker` search)
8. `08-course-detail.png` — Course Detail with syllabus, reviews & AI Similar Courses
9. `09-course-player.png` — Course Player at `100%` lesson completion
10. `10-quiz-passed.png` — Graded Quiz (`100%` pass + explanations)
11. `11-instructor-studio.png` — Instructor Studio (`My Courses`, `Edit`, `Manage Content`, `Add Quiz`)
12. `12-instructor-analytics.png` — Instructor Analytics Recharts chart
13. `13-admin-console.png` — Admin Console (`AI Microservice: ONLINE`, Recharts, User & Course tables)
14. `14-unenrolled-guard.png` — Unenrolled `/learn` error card & Enroll CTA
15. `15-profile-skills.png` — Profile & Skills proficiency editor (`/profile`)
16. `16-quiz-failed-retake.png` — Failed Quiz state with explanations & `Retake Quiz` CTA
17. `17-admin-mobile.png` — Admin Console mobile responsive view (`375x812`)

---

## 6. Remaining Limitations

1. **Third-Party YouTube Iframe Playback**: Safe `https://` protocol, `sandbox` attributes, and iframe rendering are verified, but third-party video streaming playback inside cross-origin YouTube iframes is not asserted in headless Chromium.
2. **Test Accounts Created During Runs**: Tests 3 and 7 register timestamped `e2e.*@skillpath.ai` accounts per run so existing seeded accounts and data are never reset or deleted.
3. **Browser Engine Scope**: Automated Playwright tests executed on Chromium (`159.0.8154.6`); Firefox and WebKit cross-browser matrices were not run.
4. **Re-Run Command**:
   ```powershell
   Set-Location "e2e"
   node .\node_modules\@playwright\test\cli.js test --reporter=list
   ```
