import { test, expect, Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

const SCREENSHOT_DIR = path.resolve(__dirname, '..', 'screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

interface AuditTracker {
  consoleErrors: string[];
  pageErrors: string[];
  serverErrors: string[];
}

function attachTrackers(page: Page): AuditTracker {
  const tracker: AuditTracker = {
    consoleErrors: [],
    pageErrors: [],
    serverErrors: [],
  };
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      tracker.consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    tracker.pageErrors.push(err.message);
  });
  page.on('response', (res) => {
    if (res.status() >= 500) {
      tracker.serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });
  return tracker;
}

async function checkNoHorizontalOverflow(page: Page, label: string) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    scrollWidth,
    `Horizontal overflow on ${label}: scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`,
  ).toBeLessThanOrEqual(innerWidth + 1);
}

test.describe('SkillPath AI — Complete E2E Browser Suite', () => {
  test('1. Public Landing Page, Navigation & Mobile Responsiveness', async ({ page }) => {
    const tracker = attachTrackers(page);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Learn Smarter/i })).toBeVisible();
    await expect(page.getByText('Popular Courses')).toBeVisible();
    await expect(page.getByText('Target a Role & Analyze Your Skill Gap')).toBeVisible();
    await checkNoHorizontalOverflow(page, 'Landing Desktop');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-landing-desktop.png'), fullPage: true });

    // Mobile viewport check
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Learn Smarter/i })).toBeVisible();
    await checkNoHorizontalOverflow(page, 'Landing Mobile');

    // Toggle mobile hamburger menu
    const menuBtn = page.getByRole('button', { name: 'Toggle Menu' });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    await expect(page.getByRole('link', { name: 'Log in' }).last()).toBeVisible();
    await menuBtn.click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-landing-mobile.png'), fullPage: false });

    // Mobile courses page
    await page.goto('/courses');
    await expect(page.getByRole('heading', { name: 'Explore Courses' })).toBeVisible();
    await checkNoHorizontalOverflow(page, 'Courses Mobile');

    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.serverErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('2. Student Auth, Dashboard, AI Recommendations, Career Skill-Gap, Certificates & RBAC (Alex)', async ({ page }) => {
    const tracker = attachTrackers(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    // Invalid login test
    await page.goto('/login');
    await page.getByPlaceholder('alex.student@skillpath.ai').fill('alex.student@skillpath.ai');
    await page.getByPlaceholder('••••••••').fill('WrongPassword999!');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText(/Invalid email or password/i)).toBeVisible();

    // Valid login via Demo Student quick-fill
    await page.getByRole('button', { name: /Student \(Alex\)/i }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: /Welcome back, Alex/i })).toBeVisible();

    // Verify AI Personalized Recommendations & Recharts
    await expect(page.getByText('AI-Powered Recommendations')).toBeVisible();
    await expect(page.getByText(/Python ML:/i)).toBeVisible();
    await expect(page.locator('.recharts-responsive-container').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-student-dashboard.png'), fullPage: true });

    // Switch AI modes: Content (TF-IDF) & Collaborative
    const contentRespPromise = page.waitForResponse((r) =>
      r.url().includes('/api/recommendations/content-based') && r.status() === 200,
    );
    await page.getByRole('button', { name: 'Content (TF-IDF)' }).click();
    await contentRespPromise;
    await expect(page.getByText(/content-based-tfidf-cosine/i)).toBeVisible();

    const collabRespPromise = page.waitForResponse((r) =>
      r.url().includes('/api/recommendations/collaborative') && r.status() === 200,
    );
    await page.getByRole('button', { name: 'Collaborative' }).click();
    await collabRespPromise;
    await expect(page.getByText(/user-item-collaborative-filtering/i)).toBeVisible();

    // Career Goal & Skill-Gap Analysis
    await page.goto('/career');
    await expect(page.getByRole('heading', { name: /Career Goals & Skill-Gap Analysis/i })).toBeVisible();
    await expect(page.getByText(/Full-Stack Software Engineer/).first()).toBeVisible();
    await expect(page.getByText(/Python ML: career-skill-gap-tfidf-coverage/i)).toBeVisible();
    await expect(page.locator('.recharts-responsive-container').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-career-skill-gap.png'), fullPage: true });

    // Switch career goal to Cloud & DevOps Architect and restore back to Full-Stack Software Engineer
    await page.getByRole('button', { name: /Cloud & DevOps Architect/i }).click();
    await expect(page.getByText(/Career goal updated to Cloud & DevOps Architect/i)).toBeVisible();

    await page.getByRole('button', { name: /Full-Stack Software Engineer/i }).click();
    await expect(page.getByText(/Career goal updated to Full-Stack Software Engineer/i)).toBeVisible();

    // Certificates page & public verification lookup
    await page.goto('/certificates');
    await expect(page.getByText('SP-2026-ALEX01')).toBeVisible();
    await page.getByPlaceholder(/Verify code/i).fill('SP-2026-ALEX01');
    await page.getByRole('button', { name: 'Verify' }).click();
    await expect(page).toHaveURL(/\/certificates\/verify\/SP-2026-ALEX01/);
    await expect(page.getByText('Authentic Certificate Verified')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Alex Morgan' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-certificate-verify.png'), fullPage: true });

    // RBAC protection: student redirected from /admin and /instructor
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto('/instructor');
    await expect(page).toHaveURL(/\/dashboard/);

    // Mobile responsive check on authenticated dashboard & career
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /Welcome back, Alex/i })).toBeVisible();
    await checkNoHorizontalOverflow(page, 'Dashboard Mobile');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-dashboard-mobile.png'), fullPage: false });

    await page.goto('/career');
    await expect(page.getByRole('heading', { name: /Career Goals & Skill-Gap Analysis/i })).toBeVisible();
    await checkNoHorizontalOverflow(page, 'Career Mobile');

    // Logout
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();

    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.serverErrors).toEqual([]);
  });

  test('3. Full Learning Journey: Register -> Search -> Detail -> Enroll -> Lessons -> Quiz -> Certificate PDF', async ({ page }) => {
    const tracker = attachTrackers(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    const uniqueEmail = `e2e.learner.${Date.now()}@skillpath.ai`;
    await page.goto('/register');
    await page.getByPlaceholder('Jamie Patel').fill('E2E Learner');
    await page.getByPlaceholder('jamie@example.com').fill(uniqueEmail);
    await page.getByPlaceholder('At least 6 characters').fill('Password123!');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Browse & Search Courses
    await page.goto('/courses');
    await expect(page.getByRole('heading', { name: 'Explore Courses' })).toBeVisible();
    await page.getByPlaceholder(/Search courses, topics, or skills/i).fill('Docker');
    await expect(page.getByText('Docker, Kubernetes & CI/CD for Production')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-courses-catalog.png'), fullPage: true });

    // Open Course Detail & verify Similar Courses
    await page.getByRole('link', { name: /Docker, Kubernetes & CI\/CD for Production/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Docker, Kubernetes & CI/CD for Production' })).toBeVisible();
    await expect(page.getByText('Similar Courses (AI TF-IDF Match)')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-course-detail.png'), fullPage: true });

    // Enroll Now -> Course Player
    await page.getByRole('button', { name: 'Enroll Now' }).click();
    await expect(page).toHaveURL(/\/courses\/.+\/learn/);
    await expect(page.getByText('Course Content')).toBeVisible();

    // Complete all 4 lessons
    const lessonTitles = [
      'Multi-Stage Dockerfiles & Image Optimization',
      'Docker Compose, Healthchecks & Persistent Volumes',
      'Pods, Deployments, Services & Ingress',
      'Automated Build, Test & Deploy CI/CD Workflows',
    ];
    for (const title of lessonTitles) {
      await page.getByRole('button', { name: new RegExp(title, 'i') }).click();
      const markBtn = page.getByRole('button', { name: 'Mark Lesson Complete' });
      await expect(markBtn).toBeVisible();
      await markBtn.click();
      await expect(page.getByRole('button', { name: /Completed \(Click to Undo\)/i })).toBeVisible();
    }
    await expect(page.getByText('100%')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-course-player.png'), fullPage: true });

    // Attempt and Pass Course Quiz
    await page.getByRole('button', { name: /Course Quiz/i }).click();
    await expect(page.getByText('Docker, Kubernetes & CI/CD Assessment')).toBeVisible();

    const correctOptions = [
      'They keep final production images small and secure by excluding build tools',
      'Deployment',
      'To persist database files outside the ephemeral container filesystem',
      'Continuous Integration / Continuous Delivery (or Deployment)',
    ];
    for (const opt of correctOptions) {
      await page.getByRole('button', { name: opt, exact: true }).click();
    }
    await page.getByRole('button', { name: 'Submit Quiz Answers' }).click();
    await expect(page.getByText(/Congratulations! You Passed/i)).toBeVisible();
    await expect(page.getByText('Quiz passed with 100%!')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-quiz-passed.png'), fullPage: true });

    // Certificate Tab -> Verify Issuance, Download PDF, Public Verification
    await page.getByRole('button', { name: /^Certificate$/i }).click();
    await expect(page.getByText('Verified Completion Certificate')).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PDF' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^SkillPath-Certificate-SP-\d{4}-.+\.pdf$/);

    await page.getByRole('link', { name: 'Public Verification' }).click();
    await expect(page).toHaveURL(/\/certificates\/verify\/SP-/);
    await expect(page.getByText('Authentic Certificate Verified')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'E2E Learner' })).toBeVisible();

    // Logout
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();

    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.serverErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('4. Instructor Workflow: Login, Create, Edit, Add Module/Lesson, Add Quiz, Analytics & Cleanup', async ({ page }) => {
    const tracker = attachTrackers(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto('/login');
    await page.getByRole('button', { name: /Instructor \(Dr\. Sarah\)/i }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/instructor/);
    await expect(page.getByRole('heading', { name: 'Instructor Studio' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11-instructor-studio.png'), fullPage: true });

    // Create Course with unique title
    const ts = Date.now();
    const createdTitle = `E2E Playwright Course ${ts}`;
    const editedTitle = `E2E Playwright Edited ${ts}`;
    await page.getByRole('button', { name: 'Create Course' }).click();
    await page.getByPlaceholder(/Full-Stack TypeScript Microservices/i).fill(createdTitle);
    await page.getByPlaceholder(/One-line summary/i).fill('Temporary E2E test course');
    await page.locator('textarea').first().fill('Full description for E2E Playwright browser test course.');
    await page.getByRole('button', { name: 'Create & Publish Course' }).click();
    await expect(page.getByRole('link', { name: createdTitle })).toBeVisible();

    // Locate the newly created course card
    const courseRow = page.locator('div.rounded-2xl', { hasText: createdTitle }).first();

    // Test Edit Course modal
    await courseRow.getByRole('button', { name: 'Edit' }).click();
    await page.getByLabel('Edit Course Title').fill(editedTitle);
    await page.getByRole('button', { name: 'Save Changes' }).click();
    await expect(page.getByRole('link', { name: editedTitle })).toBeVisible();

    const editedRow = page.locator('div.rounded-2xl', { hasText: editedTitle }).first();

    // Test Manage Content (Add Module + Add Lesson)
    await editedRow.getByRole('button', { name: 'Manage Content' }).click();
    await page.getByPlaceholder('New module title').fill('Module 2: Advanced Testing');
    await page.getByRole('button', { name: 'Add Module' }).click();
    await expect(page.getByText('Module 2: Advanced Testing').first()).toBeVisible();

    await page.getByPlaceholder('Lesson title').fill('End-to-End Verification Lesson');
    await page.getByPlaceholder('Lesson content').fill('Hands-on Playwright verification notes.');
    await page.getByRole('button', { name: 'Add Lesson' }).click();
    await expect(page.getByText(/End-to-End Verification Lesson/)).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    // Test Add Quiz
    await editedRow.getByRole('button', { name: 'Add Quiz' }).click();
    await page.getByPlaceholder('Question prompt').fill('Does Playwright control Chromium?');
    await page.getByPlaceholder('Option 1').fill('Yes');
    await page.getByPlaceholder('Option 2').fill('No');
    await page.getByPlaceholder('Option 3').fill('Only Firefox');
    await page.getByPlaceholder('Option 4').fill('None');
    await page.getByRole('button', { name: 'Save Quiz' }).click();
    await expect(page.getByText('Quiz added to course!')).toBeVisible();

    // Test Publish / Unpublish toggle
    await editedRow.getByRole('button', { name: 'Unpublish' }).click();
    await expect(page.getByText(/Course status changed to DRAFT/i)).toBeVisible();

    // Instructor Analytics tab
    await page.getByRole('button', { name: 'Analytics' }).click();
    await expect(page.getByText(/Enrollments & Completion Rate by Course/i)).toBeVisible();
    await expect(page.locator('.recharts-responsive-container').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12-instructor-analytics.png'), fullPage: true });

    // Clean up temporary E2E test courses only (never touches seeded courses)
    await page.getByRole('button', { name: 'My Courses' }).click();
    page.on('dialog', (dialog) => dialog.accept());
    const rowToDelete = page.locator('div.rounded-2xl', { hasText: editedTitle }).first();
    await rowToDelete.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('link', { name: editedTitle })).toHaveCount(0);

    // Clean up any leftover "E2E Playwright Test Course" from prior failed run
    while ((await page.getByRole('link', { name: 'E2E Playwright Test Course' }).count()) > 0) {
      const leftover = page.locator('div.rounded-2xl', { hasText: 'E2E Playwright Test Course' }).first();
      await leftover.getByRole('button', { name: 'Delete' }).click();
      await page.waitForTimeout(400);
    }

    // Verify Instructor cannot access /admin
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/dashboard/);

    // Logout
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();

    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.serverErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('5. Admin Workflow: Login, Platform Analytics, User Management, Self-Demotion Block & API Docs', async ({ page }) => {
    const tracker = attachTrackers(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto('/login');
    await page.getByRole('button', { name: /Admin \(Jordan\)/i }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByRole('heading', { name: /Admin Analytics & Console/i })).toBeVisible();
    await expect(page.getByText(/AI Microservice: ONLINE/i)).toBeVisible();
    await expect(page.locator('.recharts-responsive-container').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '13-admin-console.png'), fullPage: true });

    // Verify Admin self-demotion is blocked by backend
    const adminRow = page.locator('tr', { hasText: 'admin@skillpath.ai' });
    await expect(adminRow).toBeVisible();
    await adminRow.locator('select').selectOption('STUDENT');
    await expect(page.getByText(/Failed to update role/i)).toBeVisible();
    await page.reload();
    await expect(page.locator('tr', { hasText: 'admin@skillpath.ai' }).locator('select')).toHaveValue('ADMIN');

    // Verify Course Moderation dropdown works & restore back to PUBLISHED
    const modRow = page.locator('tr', { hasText: 'Modern React & Next.js Mastery' });
    await expect(modRow).toBeVisible();
    await modRow.locator('select').selectOption('DRAFT');
    await expect(page.getByText(/Course status updated to DRAFT/i)).toBeVisible();
    await modRow.locator('select').selectOption('PUBLISHED');
    await expect(page.getByText(/Course status updated to PUBLISHED/i)).toBeVisible();

    // Verify Swagger Docs & FastAPI Docs open cleanly in Chromium
    await page.goto('http://localhost:4000/api/docs');
    await expect(page.getByText(/SkillPath AI/i).first()).toBeVisible();
    await page.goto('http://localhost:8000/docs');
    await expect(page.getByText(/SkillPath AI Recommendation Microservice/i)).toBeVisible();

    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.serverErrors).toEqual([]);
  });

  test('6. Unauthenticated Route Guards, Catalog Filters/Sorting/Pagination & Invalid Certificate Lookup', async ({ page }) => {
    const tracker = attachTrackers(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    // Unauthenticated users are redirected to /login for all protected pages
    for (const protectedPath of ['/dashboard', '/career', '/certificates', '/profile', '/instructor', '/admin']) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/login/);
    }

    // Catalog filters, sorting & pagination
    await page.goto('/courses');
    await expect(page.getByRole('heading', { name: 'Explore Courses' })).toBeVisible();
    await expect(page.getByText(/Page 1 of 2/i)).toBeVisible();

    // Pagination Next -> Page 2 -> Previous -> Page 1
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText(/Page 2 of 2/i)).toBeVisible();
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect(page.getByText(/Page 1 of 2/i)).toBeVisible();

    // Filter by category pill, level dropdown, skill dropdown, sort dropdown, then reset
    await page.getByRole('button', { name: /AI & Machine Learning/i }).click();
    await expect(page.getByText('Applied Machine Learning & Recommender Systems')).toBeVisible();

    await page.locator('select').nth(0).selectOption('ADVANCED');
    await expect(page.getByText('Deep Learning & Neural Networks in Python')).toBeVisible();

    await page.locator('select').nth(2).selectOption('rating');
    await page.getByRole('button', { name: /Reset filters/i }).click();
    await expect(page.getByText(/Page 1 of 2/i)).toBeVisible();

    // Invalid certificate code public verification
    await page.goto('/certificates/verify/SP-INVALID-9999');
    await expect(page.getByText('Certificate Not Found')).toBeVisible();

    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.serverErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('7. Student Profile/Skills Editor, Unenrolled Player Guard, Course Review & Quiz Fail/Retake Flow', async ({ page }) => {
    const tracker = attachTrackers(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    // Register a fresh student so seeded accounts remain untouched
    const ts = Date.now();
    await page.goto('/register');
    await page.getByPlaceholder('Jamie Patel').fill('E2E Profile Tester');
    await page.getByPlaceholder('jamie@example.com').fill(`e2e.profile.${ts}@skillpath.ai`);
    await page.getByPlaceholder('At least 6 characters').fill('Password123!');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Look up TypeScript course ID via catalog link and test unenrolled /learn guard
    await page.goto('/courses');
    await page.getByPlaceholder(/Search courses, topics, or skills/i).fill('TypeScript Fundamentals');
    const tsCourseLink = page.getByRole('link', { name: /TypeScript Fundamentals to Advanced Patterns/i }).first();
    await expect(tsCourseLink).toBeVisible();
    const courseHref = await tsCourseLink.getAttribute('href');
    expect(courseHref).toBeTruthy();

    await page.goto(`${courseHref}/learn`);
    await expect(page.getByText('Unable to Open Course Player')).toBeVisible();
    await expect(page.getByRole('link', { name: /View Course Details & Enroll/i })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '14-unenrolled-guard.png'), fullPage: false });

    // Profile & Skills proficiency editor persistence
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: /Profile & Skills/i })).toBeVisible();
    const bioText = `E2E bio updated at ${ts}`;
    await page.locator('textarea').fill(bioText);
    await page.getByRole('button', { name: 'Save Profile' }).click();
    await expect(page.getByText('Profile updated!')).toBeVisible();

    const dockerRow = page.locator('div.rounded-xl', { hasText: /^Docker/ }).first();
    await dockerRow.getByRole('button', { name: '4', exact: true }).click();
    await page.getByRole('button', { name: 'Save Skills' }).click();
    await expect(page.getByText(/Skills saved!/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '15-profile-skills.png'), fullPage: true });

    await page.reload();
    await expect(page.locator('textarea')).toHaveValue(bioText);

    // Enroll in TypeScript course & submit a 5-star review
    await page.goto(courseHref!);
    await page.getByRole('button', { name: 'Enroll Now' }).click();
    await expect(page).toHaveURL(/\/learn/);

    await page.goto(courseHref!);
    await page.getByPlaceholder('Share what you learned...').fill(`Great TypeScript course ${ts}`);
    await page.getByRole('button', { name: 'Submit Review' }).click();
    await expect(page.getByText('Review submitted!')).toBeVisible();
    await expect(page.getByText(`Great TypeScript course ${ts}`)).toBeVisible();

    // Quiz Fail -> Explanations -> Certificate Ineligibility -> Retake Quiz -> Pass
    await page.goto(`${courseHref}/learn`);
    await page.getByRole('button', { name: /Course Quiz/i }).click();
    await expect(page.getByText('TypeScript Proficiency Check')).toBeVisible();

    // Intentionally pick wrong answers
    const wrongOptions = ['Required<T>', 'any', 'Pick<T, K>', 'Only in the browser at runtime'];
    for (const opt of wrongOptions) {
      await page.getByRole('button', { name: opt, exact: true }).click();
    }
    await page.getByRole('button', { name: 'Submit Quiz Answers' }).click();
    await expect(page.getByText(/Keep Practicing — Try Again/i)).toBeVisible();
    await expect(page.getByText(/Explanation:/i).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '16-quiz-failed-retake.png'), fullPage: true });

    // Click Retake Quiz directly on Quiz tab and pass
    await page.getByRole('button', { name: 'Retake Quiz' }).click();
    const rightOptions = ['Partial<T>', 'unknown', 'Omit<T, K>', 'At compile time'];
    for (const opt of rightOptions) {
      await page.getByRole('button', { name: opt, exact: true }).click();
    }
    await page.getByRole('button', { name: 'Submit Quiz Answers' }).click();
    await expect(page.getByText(/Congratulations! You Passed/i)).toBeVisible();

    // Certificate tab before 100% lessons completed -> Claim should report not eligible
    await page.getByRole('button', { name: /^Certificate$/i }).click();
    await page.getByRole('button', { name: 'Claim Completion Certificate' }).click();
    await expect(page.getByText(/Complete 100% of course lessons/i)).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).click();
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.serverErrors).toEqual([]);
  });

  test('8. Instructor Module/Lesson Deletion & Mobile Responsiveness on Instructor/Profile', async ({ page }) => {
    const tracker = attachTrackers(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto('/login');
    await page.getByRole('button', { name: /Instructor \(Dr\. Sarah\)/i }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/instructor/);

    const ts = Date.now();
    const courseName = `E2E DeleteContent ${ts}`;
    await page.getByRole('button', { name: 'Create Course' }).click();
    await page.getByPlaceholder(/Full-Stack TypeScript Microservices/i).fill(courseName);
    await page.getByPlaceholder(/One-line summary/i).fill('Testing module and lesson deletion');
    await page.locator('textarea').first().fill('Temporary course for deletion flow.');
    await page.getByRole('button', { name: 'Create & Publish Course' }).click();
    await expect(page.getByRole('link', { name: courseName })).toBeVisible();

    const row = page.locator('div.rounded-2xl', { hasText: courseName }).first();
    await row.getByRole('button', { name: 'Manage Content' }).click();

    // Add a 2nd module and a lesson, then delete both
    await page.getByPlaceholder('New module title').fill('Temp Module To Delete');
    await page.getByRole('button', { name: 'Add Module' }).click();
    await expect(page.getByText('Temp Module To Delete').first()).toBeVisible();

    await page.getByPlaceholder('Lesson title').fill('Temp Lesson To Remove');
    await page.getByPlaceholder('Lesson content').fill('Temporary lesson body.');
    await page.getByRole('button', { name: 'Add Lesson' }).click();
    await expect(page.getByText(/Temp Lesson To Remove/)).toBeVisible();

    const lessonItem = page.locator('div', { hasText: /^Temp Lesson To Remove/ }).first();
    await lessonItem.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByText('Lesson removed')).toBeVisible();

    const modCard = page.locator('div.rounded-xl', { hasText: 'Temp Module To Delete' }).first();
    await modCard.getByRole('button', { name: 'Delete Module' }).click();
    await expect(page.getByText('Module removed')).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    // Clean up temporary course
    page.on('dialog', (d) => d.accept());
    await row.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('link', { name: courseName })).toHaveCount(0);

    // Mobile responsive checks on /instructor and /profile
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/instructor');
    await expect(page.getByRole('heading', { name: 'Instructor Studio' })).toBeVisible();
    await checkNoHorizontalOverflow(page, 'Instructor Mobile');

    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: /Profile & Skills/i })).toBeVisible();
    await checkNoHorizontalOverflow(page, 'Profile Mobile');

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole('button', { name: 'Sign out' }).click();
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.serverErrors).toEqual([]);
    expect(tracker.consoleErrors).toEqual([]);
  });

  test('9. Admin Non-Self Role Update & Restore, Duplicate Skill Validation & Mobile Checks', async ({ page }) => {
    const tracker = attachTrackers(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto('/login');
    await page.getByRole('button', { name: /Admin \(Jordan\)/i }).click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/admin/);

    // Duplicate skill validation (should return 409 error toast without adding duplicate)
    await page.getByPlaceholder(/Terraform, PyTorch, Redis/i).fill('TypeScript');
    await page.getByRole('button', { name: 'Add Skill' }).click();
    await expect(page.getByText(/Skill already exists/i)).toBeVisible();

    // Non-self user role update & restore (chloe.wright@skillpath.ai: STUDENT -> INSTRUCTOR -> STUDENT)
    const chloeRow = page.locator('tr', { hasText: 'chloe.wright@skillpath.ai' });
    await expect(chloeRow).toBeVisible();
    await chloeRow.locator('select').selectOption('INSTRUCTOR');
    await expect(page.getByText('User role updated')).toBeVisible();
    await page.reload();
    await expect(page.locator('tr', { hasText: 'chloe.wright@skillpath.ai' }).locator('select')).toHaveValue('INSTRUCTOR');

    await page.locator('tr', { hasText: 'chloe.wright@skillpath.ai' }).locator('select').selectOption('STUDENT');
    await expect(page.getByText('User role updated')).toBeVisible();
    await page.reload();
    await expect(page.locator('tr', { hasText: 'chloe.wright@skillpath.ai' }).locator('select')).toHaveValue('STUDENT');

    // Mobile responsive checks on /admin and /certificates
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /Admin Analytics & Console/i })).toBeVisible();
    await checkNoHorizontalOverflow(page, 'Admin Mobile');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '17-admin-mobile.png'), fullPage: false });

    await page.goto('/certificates');
    await expect(page.getByRole('heading', { name: 'My Certificates' })).toBeVisible();
    await checkNoHorizontalOverflow(page, 'Certificates Mobile');

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole('button', { name: 'Sign out' }).click();
    expect(tracker.pageErrors).toEqual([]);
    expect(tracker.serverErrors).toEqual([]);
  });
});
