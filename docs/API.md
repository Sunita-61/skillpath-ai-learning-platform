# API Reference

## Backend REST API (`http://localhost:4000/api`)
Interactive Swagger UI is available at **`http://localhost:4000/api/docs`**.

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a Student or Instructor account with optional initial skills |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password and receive a JWT |
| `GET` | `/api/auth/me` | JWT | Get authenticated user profile, skills, and target career |

### Users & Skills (`/api/users`, `/api/skills`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/skills` | Public | List all platform skills |
| `POST` | `/api/skills` | Admin | Create a new skill |
| `PATCH` | `/api/users/me` | JWT | Update profile name, bio, avatar |
| `PUT` | `/api/users/me/skills` | JWT | Update self-reported skill proficiencies (1–5) |
| `GET` | `/api/users` | Admin | List all users with enrollment/certificate counts |
| `PATCH` | `/api/users/:id/role` | Admin | Change a user's role (`STUDENT`, `INSTRUCTOR`, `ADMIN`) |

### Courses (`/api/courses`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/courses` | Optional JWT | Search, filter (`category`, `level`, `skill`), sort (`popular`, `rating`, `newest`, `duration`), paginate |
| `GET` | `/api/courses/categories` | Public | List distinct course categories with counts |
| `GET` | `/api/courses/instructor/mine` | Instructor/Admin | List authored courses (including drafts) |
| `GET` | `/api/courses/:id` | Optional JWT | Course details, syllabus, reviews, sanitized quizzes |
| `POST` | `/api/courses` | Instructor/Admin | Create course with skills, modules, and lessons |
| `PATCH` | `/api/courses/:id` | Owner/Admin | Update course details, skills, or publish status |
| `DELETE` | `/api/courses/:id` | Owner/Admin | Delete course |
| `POST` | `/api/courses/:id/modules` | Owner/Admin | Add module |
| `POST` | `/api/courses/:id/modules/:moduleId/lessons` | Owner/Admin | Add lesson |
| `POST` | `/api/courses/:id/reviews` | Enrolled JWT | Create or update course rating (1–5) & review |

### Enrollments & Progress (`/api/enrollments`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/enrollments/:courseId` | JWT | Enroll in a course |
| `GET` | `/api/enrollments/my` | JWT | List current user's enrollments with progress |
| `GET` | `/api/enrollments/:courseId/progress` | JWT | Detailed lesson completion state, quiz status, certificate |
| `POST` | `/api/enrollments/:courseId/lessons/:lessonId/toggle` | JWT | Toggle lesson completion, recalculate progress, auto-award skills & certificate when eligible |

### Quizzes (`/api/quizzes`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/quizzes/course/:courseId` | Instructor/Admin | Create a quiz with questions and options |
| `GET` | `/api/quizzes/:quizId` | JWT | Fetch quiz (correct answers hidden for students) |
| `POST` | `/api/quizzes/:quizId/submit` | JWT | Grade answers, persist attempt, return score + explanations |
| `GET` | `/api/quizzes/:quizId/attempts` | JWT | Fetch student's attempt history |

### Certificates (`/api/certificates`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/certificates/my` | JWT | List earned certificates |
| `POST` | `/api/certificates/issue/:courseId` | JWT | Verify completion criteria and issue certificate |
| `GET` | `/api/certificates/verify/:code` | Public | Public verification lookup by certificate code |
| `GET` | `/api/certificates/:id/download` | JWT | Download landscape A4 PDF certificate (`application/pdf`) |

### Careers & Skill-Gap Analysis (`/api/careers`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/careers` | Public | List career paths with required skills |
| `POST` | `/api/careers` | Admin | Create career path |
| `POST` | `/api/careers/select` | JWT | Set user's target career goal |
| `GET` | `/api/careers/skill-gap` | JWT | Compute readiness %, acquired/partial/missing skills, and AI skill-gap course recommendations |

### AI Recommendations (`/api/recommendations`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/recommendations/personalized` | JWT | Hybrid personalized recommendations (TF-IDF + Collaborative + Skill-Gap) |
| `GET` | `/api/recommendations/content-based` | JWT | Content-based TF-IDF recommendations |
| `GET` | `/api/recommendations/collaborative` | JWT | Collaborative filtering recommendations |
| `GET` | `/api/recommendations/similar/:courseId` | Public | Similar courses via TF-IDF + Cosine Similarity |
| `GET` | `/api/recommendations/trending` | Public | Top-rated & most enrolled courses |

### Analytics (`/api/analytics`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/analytics/student` | JWT | Student KPIs, progress by category, quiz history, top skills |
| `GET` | `/api/analytics/instructor` | Instructor/Admin | Course enrollments, completion rates, ratings, quiz pass rates |
| `GET` | `/api/analytics/admin` | Admin | Platform totals, users by role, category distribution, AI service health |

---

## Python AI Recommendation Microservice (`http://localhost:8000`)
Interactive OpenAPI docs available at **`http://localhost:8000/docs`**.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service health & active ML algorithms |
| `POST` | `/recommend/similar` | TF-IDF + Cosine Similarity similar courses |
| `POST` | `/recommend/content-based` | Content-based TF-IDF user-profile recommendations |
| `POST` | `/recommend/collaborative` | User-item matrix + user-user cosine similarity recommendations |
| `POST` | `/recommend/personalized` | Hybrid personalized recommendations (adaptive warm/cold-start) |
| `POST` | `/recommend/hybrid` | Explicit alias for hybrid personalized recommendations |
| `POST` | `/recommend/skill-gap` | Career skill-gap coverage + semantic TF-IDF recommendations |
