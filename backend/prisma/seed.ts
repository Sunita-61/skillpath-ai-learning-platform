import { PrismaClient, Role, CourseLevel, CourseStatus, LessonType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SkillPath AI database...');

  // 1. Skills (25 core tech skills)
  const skillsData = [
    { name: 'TypeScript', category: 'Programming' },
    { name: 'React', category: 'Frontend' },
    { name: 'Next.js', category: 'Frontend' },
    { name: 'Tailwind CSS', category: 'Frontend' },
    { name: 'Node.js', category: 'Backend' },
    { name: 'NestJS', category: 'Backend' },
    { name: 'REST APIs', category: 'Backend' },
    { name: 'GraphQL', category: 'Backend' },
    { name: 'PostgreSQL', category: 'Database' },
    { name: 'SQL', category: 'Database' },
    { name: 'Python', category: 'Programming' },
    { name: 'FastAPI', category: 'Backend' },
    { name: 'Pandas', category: 'Data Science' },
    { name: 'NumPy', category: 'Data Science' },
    { name: 'Scikit-Learn', category: 'AI & ML' },
    { name: 'Machine Learning', category: 'AI & ML' },
    { name: 'Deep Learning', category: 'AI & ML' },
    { name: 'Data Visualization', category: 'Data Science' },
    { name: 'Statistics', category: 'Data Science' },
    { name: 'Docker', category: 'Cloud & DevOps' },
    { name: 'Kubernetes', category: 'Cloud & DevOps' },
    { name: 'AWS', category: 'Cloud & DevOps' },
    { name: 'CI/CD', category: 'Cloud & DevOps' },
    { name: 'Linux', category: 'Cloud & DevOps' },
    { name: 'System Design', category: 'Architecture' },
  ];

  const skillMap = new Map<string, string>();
  for (const s of skillsData) {
    const skill = await prisma.skill.upsert({
      where: { name: s.name },
      update: { category: s.category },
      create: s,
    });
    skillMap.set(skill.name, skill.id);
  }

  // 2. Career Paths (5 paths with required skills)
  const careerPathsData = [
    {
      title: 'Full-Stack Software Engineer',
      slug: 'full-stack-software-engineer',
      description:
        'Design, build, and deploy scalable end-to-end web applications from responsive React/Next.js interfaces to NestJS APIs, PostgreSQL databases, and Dockerized cloud infrastructure.',
      averageSalary: '$125,000 - $165,000',
      demandLevel: 'Very High',
      skills: [
        { name: 'TypeScript', requiredLevel: 4, importance: 'CORE' },
        { name: 'React', requiredLevel: 4, importance: 'CORE' },
        { name: 'Next.js', requiredLevel: 3, importance: 'CORE' },
        { name: 'Node.js', requiredLevel: 4, importance: 'CORE' },
        { name: 'NestJS', requiredLevel: 3, importance: 'CORE' },
        { name: 'PostgreSQL', requiredLevel: 3, importance: 'CORE' },
        { name: 'Docker', requiredLevel: 3, importance: 'CORE' },
        { name: 'System Design', requiredLevel: 3, importance: 'RECOMMENDED' },
        { name: 'CI/CD', requiredLevel: 3, importance: 'RECOMMENDED' },
      ],
    },
    {
      title: 'Machine Learning Engineer',
      slug: 'machine-learning-engineer',
      description:
        'Architect, train, evaluate, and serve production machine learning models, recommendation engines, and deep learning pipelines with Python, Scikit-Learn, FastAPI, and Docker.',
      averageSalary: '$140,000 - $190,000',
      demandLevel: 'Very High',
      skills: [
        { name: 'Python', requiredLevel: 5, importance: 'CORE' },
        { name: 'Machine Learning', requiredLevel: 4, importance: 'CORE' },
        { name: 'Scikit-Learn', requiredLevel: 4, importance: 'CORE' },
        { name: 'Deep Learning', requiredLevel: 4, importance: 'CORE' },
        { name: 'Pandas', requiredLevel: 4, importance: 'CORE' },
        { name: 'NumPy', requiredLevel: 4, importance: 'CORE' },
        { name: 'FastAPI', requiredLevel: 3, importance: 'RECOMMENDED' },
        { name: 'Docker', requiredLevel: 3, importance: 'RECOMMENDED' },
      ],
    },
    {
      title: 'Data Scientist',
      slug: 'data-scientist',
      description:
        'Transform raw data into actionable business insights using statistical modeling, SQL analytics, Python data pipelines, predictive machine learning, and compelling visualizations.',
      averageSalary: '$120,000 - $160,000',
      demandLevel: 'High',
      skills: [
        { name: 'Python', requiredLevel: 4, importance: 'CORE' },
        { name: 'Pandas', requiredLevel: 4, importance: 'CORE' },
        { name: 'NumPy', requiredLevel: 4, importance: 'CORE' },
        { name: 'Statistics', requiredLevel: 4, importance: 'CORE' },
        { name: 'SQL', requiredLevel: 4, importance: 'CORE' },
        { name: 'Data Visualization', requiredLevel: 4, importance: 'CORE' },
        { name: 'Machine Learning', requiredLevel: 3, importance: 'RECOMMENDED' },
        { name: 'Scikit-Learn', requiredLevel: 3, importance: 'RECOMMENDED' },
      ],
    },
    {
      title: 'Cloud & DevOps Architect',
      slug: 'cloud-devops-architect',
      description:
        'Automate deployments, manage container orchestration at scale, and design resilient cloud-native systems with Docker, Kubernetes, AWS, Linux, and CI/CD.',
      averageSalary: '$135,000 - $180,000',
      demandLevel: 'Very High',
      skills: [
        { name: 'Docker', requiredLevel: 5, importance: 'CORE' },
        { name: 'Kubernetes', requiredLevel: 4, importance: 'CORE' },
        { name: 'AWS', requiredLevel: 4, importance: 'CORE' },
        { name: 'CI/CD', requiredLevel: 4, importance: 'CORE' },
        { name: 'Linux', requiredLevel: 4, importance: 'CORE' },
        { name: 'System Design', requiredLevel: 4, importance: 'CORE' },
        { name: 'Python', requiredLevel: 3, importance: 'RECOMMENDED' },
      ],
    },
    {
      title: 'Frontend & UI Engineer',
      slug: 'frontend-ui-engineer',
      description:
        'Craft fast, accessible, responsive web applications and design systems using React, Next.js, TypeScript, Tailwind CSS, and modern API integration.',
      averageSalary: '$115,000 - $155,000',
      demandLevel: 'High',
      skills: [
        { name: 'TypeScript', requiredLevel: 4, importance: 'CORE' },
        { name: 'React', requiredLevel: 5, importance: 'CORE' },
        { name: 'Next.js', requiredLevel: 4, importance: 'CORE' },
        { name: 'Tailwind CSS', requiredLevel: 4, importance: 'CORE' },
        { name: 'REST APIs', requiredLevel: 3, importance: 'CORE' },
        { name: 'GraphQL', requiredLevel: 3, importance: 'RECOMMENDED' },
      ],
    },
  ];

  const careerMap = new Map<string, string>();
  for (const cp of careerPathsData) {
    const career = await prisma.careerPath.upsert({
      where: { slug: cp.slug },
      update: {
        title: cp.title,
        description: cp.description,
        averageSalary: cp.averageSalary,
        demandLevel: cp.demandLevel,
      },
      create: {
        title: cp.title,
        slug: cp.slug,
        description: cp.description,
        averageSalary: cp.averageSalary,
        demandLevel: cp.demandLevel,
      },
    });
    careerMap.set(cp.slug, career.id);

    for (const reqSkill of cp.skills) {
      const skillId = skillMap.get(reqSkill.name);
      if (!skillId) continue;
      await prisma.careerSkill.upsert({
        where: { careerPathId_skillId: { careerPathId: career.id, skillId } },
        update: { requiredLevel: reqSkill.requiredLevel, importance: reqSkill.importance },
        create: {
          careerPathId: career.id,
          skillId,
          requiredLevel: reqSkill.requiredLevel,
          importance: reqSkill.importance,
        },
      });
    }
  }

  // 3. Users (Admin, 3 Instructors, 6 Students)
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const usersData = [
    {
      email: 'admin@skillpath.ai',
      name: 'Jordan Rivera',
      role: Role.ADMIN,
      bio: 'Platform Administrator & Learning Architect at SkillPath AI.',
    },
    {
      email: 'sarah.chen@skillpath.ai',
      name: 'Dr. Sarah Chen',
      role: Role.INSTRUCTOR,
      bio: 'Staff Full-Stack Architect with 12+ years building TypeScript, React, Next.js, and NestJS platforms.',
    },
    {
      email: 'marcus.vance@skillpath.ai',
      name: 'Marcus Vance',
      role: Role.INSTRUCTOR,
      bio: 'Principal Cloud & DevOps Engineer specializing in Docker, Kubernetes, AWS, and distributed systems.',
    },
    {
      email: 'priya.nair@skillpath.ai',
      name: 'Dr. Priya Nair',
      role: Role.INSTRUCTOR,
      bio: 'Lead AI/ML Scientist & Educator focused on Scikit-Learn, Recommender Systems, and Deep Learning.',
    },
    {
      email: 'alex.student@skillpath.ai',
      name: 'Alex Morgan',
      role: Role.STUDENT,
      bio: 'Aspiring Full-Stack Software Engineer transitioning from frontend development to full-stack & cloud.',
      targetCareerSlug: 'full-stack-software-engineer',
    },
    {
      email: 'maya.lin@skillpath.ai',
      name: 'Maya Lin',
      role: Role.STUDENT,
      bio: 'CS graduate building production web and microservices systems.',
      targetCareerSlug: 'full-stack-software-engineer',
    },
    {
      email: 'david.kim@skillpath.ai',
      name: 'David Kim',
      role: Role.STUDENT,
      bio: 'Data analyst leveling up into Machine Learning Engineering.',
      targetCareerSlug: 'machine-learning-engineer',
    },
    {
      email: 'elena.rossi@skillpath.ai',
      name: 'Elena Rossi',
      role: Role.STUDENT,
      bio: 'Backend engineer exploring Cloud & DevOps architecture.',
      targetCareerSlug: 'cloud-devops-architect',
    },
    {
      email: 'omar.hassan@skillpath.ai',
      name: 'Omar Hassan',
      role: Role.STUDENT,
      bio: 'Statistics major aiming for a Data Scientist role.',
      targetCareerSlug: 'data-scientist',
    },
    {
      email: 'chloe.wright@skillpath.ai',
      name: 'Chloe Wright',
      role: Role.STUDENT,
      bio: 'UI designer learning React, Next.js, and TypeScript.',
      targetCareerSlug: 'frontend-ui-engineer',
    },
  ];

  const userMap = new Map<string, string>();
  for (const u of usersData) {
    const targetCareerId = u.targetCareerSlug ? careerMap.get(u.targetCareerSlug) ?? null : null;
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, bio: u.bio, targetCareerId },
      create: {
        email: u.email,
        passwordHash,
        name: u.name,
        role: u.role,
        bio: u.bio,
        targetCareerId,
      },
    });
    userMap.set(u.email, user.id);
  }

  // 4. Courses (12 rich courses with modules, lessons, skills, quizzes)
  const sarahId = userMap.get('sarah.chen@skillpath.ai')!;
  const marcusId = userMap.get('marcus.vance@skillpath.ai')!;
  const priyaId = userMap.get('priya.nair@skillpath.ai')!;

  const coursesData = [
    {
      slug: 'modern-react-nextjs-mastery',
      title: 'Modern React & Next.js Mastery',
      shortDescription: 'Build production-grade web apps with React 19, Next.js App Router, TypeScript, and Tailwind CSS.',
      description:
        'Master modern frontend engineering from component architecture and hooks to server components, routing, Tailwind CSS responsive layouts, and REST API integration.',
      category: 'Web Development',
      level: CourseLevel.INTERMEDIATE,
      durationHours: 14.5,
      tags: ['react', 'nextjs', 'typescript', 'frontend', 'tailwind'],
      instructorId: sarahId,
      skills: [
        { name: 'React', weight: 4 },
        { name: 'Next.js', weight: 4 },
        { name: 'TypeScript', weight: 4 },
        { name: 'Tailwind CSS', weight: 4 },
      ],
      modules: [
        {
          title: 'React & TypeScript Foundations',
          lessons: [
            {
              title: 'Typed Components, Props & Custom Hooks',
              videoUrl: 'https://www.youtube.com/embed/SqcY0GlETPk',
              type: LessonType.VIDEO,
              durationMin: 18,
              content:
                'Learn how to structure strictly typed React components using TypeScript interfaces, generic props, and reusable custom hooks for state and data fetching.',
            },
            {
              title: 'State Management & Context Patterns',
              videoUrl: 'https://www.youtube.com/embed/5LrDIWkK_Bc',
              type: LessonType.VIDEO,
              durationMin: 15,
              content:
                'Design clean React Context providers for authentication, theme state, and optimistic UI updates without unnecessary re-renders.',
            },
          ],
        },
        {
          title: 'Next.js App Router & Tailwind UI',
          lessons: [
            {
              title: 'App Router Layouts, Dynamic Routes & Loading States',
              videoUrl: 'https://www.youtube.com/embed/wm5gMKuwSYk',
              type: LessonType.VIDEO,
              durationMin: 22,
              content:
                'Build nested layouts, dynamic `[id]` routes, and responsive navigation bars using the Next.js App Router.',
            },
            {
              title: 'Responsive Design Systems with Tailwind CSS',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 12,
              content:
                'Craft accessible, responsive cards, grids, and dashboards using Tailwind utility classes, mobile-first breakpoints, and clean visual hierarchy.',
            },
          ],
        },
      ],
      quiz: {
        title: 'React & Next.js Mastery Assessment',
        passingScore: 70,
        questions: [
          {
            question: 'Which Next.js App Router directive is required when using React hooks like useState or useEffect?',
            options: ['"use server"', '"use client"', '"use strict"', '"use hook"'],
            correctIndex: 1,
            explanation: 'Components using browser hooks or event handlers must include the "use client" directive at the top of the file.',
          },
          {
            question: 'What is the primary benefit of typing component props with TypeScript interfaces?',
            options: [
              'Faster CSS rendering in browsers',
              'Compile-time type safety and autocomplete for component contracts',
              'Automatic database migrations',
              'Eliminates the need for React keys',
            ],
            correctIndex: 1,
            explanation: 'TypeScript catches prop mismatches at compile time before code reaches production.',
          },
          {
            question: 'In Next.js App Router, how do you define a dynamic route segment for course IDs?',
            options: ['courses/:id/page.tsx', 'courses/[id]/page.tsx', 'courses/{id}/page.tsx', 'courses/id.tsx'],
            correctIndex: 1,
            explanation: 'Square brackets like [id] denote dynamic route parameters in Next.js.',
          },
          {
            question: 'Which Tailwind CSS prefix applies styles on medium viewports (768px and above)?',
            options: ['sm:', 'md:', 'lg:', 'xl:'],
            correctIndex: 1,
            explanation: 'Tailwind uses mobile-first breakpoints where md: targets min-width 768px.',
          },
        ],
      },
    },
    {
      slug: 'nestjs-postgresql-enterprise-apis',
      title: 'Enterprise REST APIs with NestJS, Prisma & PostgreSQL',
      shortDescription: 'Architect secure, modular Node.js backends with NestJS, Prisma ORM, JWT auth, and RBAC.',
      description:
        'Go beyond toy Express apps. Build structured, testable NestJS services with dependency injection, Prisma ORM relational modeling, DTO validation, JWT authentication, and Role-Based Access Control.',
      category: 'Web Development',
      level: CourseLevel.INTERMEDIATE,
      durationHours: 16.0,
      tags: ['nestjs', 'nodejs', 'prisma', 'postgresql', 'backend', 'jwt'],
      instructorId: sarahId,
      skills: [
        { name: 'NestJS', weight: 4 },
        { name: 'Node.js', weight: 4 },
        { name: 'PostgreSQL', weight: 4 },
        { name: 'REST APIs', weight: 4 },
        { name: 'TypeScript', weight: 4 },
      ],
      modules: [
        {
          title: 'NestJS Modular Architecture',
          lessons: [
            {
              title: 'Modules, Controllers, Providers & Dependency Injection',
              videoUrl: 'https://www.youtube.com/embed/GHTA143_b-s',
              type: LessonType.VIDEO,
              durationMin: 20,
              content:
                'Understand how NestJS organizes backend domains into cohesive modules with injectable services and DTO validation pipes.',
            },
            {
              title: 'Relational Schema Design with Prisma & PostgreSQL',
              videoUrl: 'https://www.youtube.com/embed/RebA5J-rlwg',
              type: LessonType.VIDEO,
              durationMin: 24,
              content:
                'Model one-to-many and many-to-many relationships, composite unique keys, and cascading deletes in Prisma schema.',
            },
          ],
        },
        {
          title: 'Security: JWT Authentication & RBAC',
          lessons: [
            {
              title: 'Password Hashing & Passport JWT Strategy',
              videoUrl: 'https://www.youtube.com/embed/mbsmsi7l3r4',
              type: LessonType.VIDEO,
              durationMin: 18,
              content:
                'Hash passwords securely with bcrypt and protect REST endpoints using Passport JWT guards.',
            },
            {
              title: 'Implementing Role-Based Access Control Guards',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 15,
              content:
                'Combine custom @Roles() decorators with NestJS Reflector and CanActivate guards to enforce Student, Instructor, and Admin permissions.',
            },
          ],
        },
      ],
      quiz: {
        title: 'NestJS & PostgreSQL Backend Quiz',
        passingScore: 70,
        questions: [
          {
            question: 'Which NestJS building block is responsible for enforcing authentication or role permissions before a route handler executes?',
            options: ['Pipe', 'Guard', 'Interceptor', 'Filter'],
            correctIndex: 1,
            explanation: 'Guards implement CanActivate to determine whether a request is allowed to proceed to the route handler.',
          },
          {
            question: 'What does `ValidationPipe({ whitelist: true })` do in NestJS?',
            options: [
              'Allows all fields without validation',
              'Strips properties that do not have validation decorators in the DTO',
              'Encrypts the request body',
              'Caches GET requests automatically',
            ],
            correctIndex: 1,
            explanation: 'whitelist: true strips unexpected properties from incoming payloads, preventing mass-assignment issues.',
          },
          {
            question: 'In Prisma, what does `@@unique([userId, courseId])` enforce?',
            options: [
              'Each user can only exist once',
              'A user can enroll in a specific course at most once',
              'Course IDs must be integers',
              'Deletes all enrollments on update',
            ],
            correctIndex: 1,
            explanation: 'Composite unique constraints prevent duplicate (userId, courseId) rows in the database.',
          },
          {
            question: 'Why should passwords be hashed with bcrypt instead of stored in plain text or MD5?',
            options: [
              'bcrypt is reversible for password recovery',
              'bcrypt uses salting and an adaptive cost factor to resist brute-force attacks',
              'MD5 is not supported in Node.js',
              'bcrypt compresses strings to save disk space',
            ],
            correctIndex: 1,
            explanation: 'bcrypt automatically salts hashes and slows down brute-force cracking attempts.',
          },
        ],
      },
    },
    {
      slug: 'typescript-fundamentals-to-advanced',
      title: 'TypeScript Fundamentals to Advanced Patterns',
      shortDescription: 'Write rock-solid full-stack JavaScript with TypeScript generics, utility types, and strict type narrowing.',
      description:
        'A comprehensive guide to mastering TypeScript for both frontend React and backend Node.js/NestJS applications.',
      category: 'Web Development',
      level: CourseLevel.BEGINNER,
      durationHours: 10.0,
      tags: ['typescript', 'javascript', 'programming'],
      instructorId: sarahId,
      skills: [
        { name: 'TypeScript', weight: 4 },
        { name: 'Node.js', weight: 3 },
      ],
      modules: [
        {
          title: 'Core Types & Narrowing',
          lessons: [
            {
              title: 'Interfaces, Type Aliases & Union Types',
              videoUrl: 'https://www.youtube.com/embed/BCg4U1FzODs',
              type: LessonType.VIDEO,
              durationMin: 16,
              content: 'Master discriminated unions, optional properties, and strict null checking.',
            },
            {
              title: 'Generics & Utility Types in Practice',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 14,
              content: 'Use Partial, Pick, Omit, Record, and generic functions to eliminate code duplication.',
            },
          ],
        },
        {
          title: 'Async & Full-Stack Type Sharing',
          lessons: [
            {
              title: 'Typing Async Promises & API Responses',
              videoUrl: 'https://www.youtube.com/embed/d56mG7DezGs',
              type: LessonType.VIDEO,
              durationMin: 18,
              content: 'Build end-to-end type-safe Axios clients and error handlers.',
            },
            {
              title: 'Strict tsconfig Best Practices',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 10,
              content: 'Configure strictNullChecks, path aliases, and clean build outputs.',
            },
          ],
        },
      ],
      quiz: {
        title: 'TypeScript Proficiency Check',
        passingScore: 70,
        questions: [
          {
            question: 'Which TypeScript utility type makes all properties of type T optional?',
            options: ['Required<T>', 'Partial<T>', 'Readonly<T>', 'Record<T>'],
            correctIndex: 1,
            explanation: 'Partial<T> marks every property in T as optional.',
          },
          {
            question: 'What is the safest type to use when receiving unknown external JSON data before validating it?',
            options: ['any', 'unknown', 'never', 'object'],
            correctIndex: 1,
            explanation: 'unknown forces type narrowing before operations can be performed, unlike any.',
          },
          {
            question: 'Which utility type creates a new type by removing specific keys from an existing type?',
            options: ['Pick<T, K>', 'Omit<T, K>', 'Extract<T, K>', 'ReturnType<T>'],
            correctIndex: 1,
            explanation: 'Omit<T, K> constructs a type with all properties of T except those in K.',
          },
          {
            question: 'When does TypeScript type checking occur?',
            options: ['Only in the browser at runtime', 'At compile time', 'Inside PostgreSQL', 'Only during npm install'],
            correctIndex: 1,
            explanation: 'TypeScript performs static type checking at compile time and emits plain JavaScript.',
          },
        ],
      },
    },
    {
      slug: 'graphql-modern-api-design',
      title: 'GraphQL & Modern API Architecture',
      shortDescription: 'Design flexible GraphQL schemas, resolvers, and high-performance REST/GraphQL gateways.',
      description:
        'Compare REST and GraphQL trade-offs, build typed GraphQL schemas, prevent N+1 queries with DataLoader, and integrate with React.',
      category: 'Web Development',
      level: CourseLevel.INTERMEDIATE,
      durationHours: 11.0,
      tags: ['graphql', 'apis', 'nodejs', 'backend'],
      instructorId: sarahId,
      skills: [
        { name: 'GraphQL', weight: 4 },
        { name: 'REST APIs', weight: 4 },
        { name: 'Node.js', weight: 3 },
      ],
      modules: [
        {
          title: 'GraphQL Schemas & Resolvers',
          lessons: [
            {
              title: 'Queries, Mutations & Schema Definition Language',
              videoUrl: 'https://www.youtube.com/embed/ed8SzALpx1Q',
              type: LessonType.VIDEO,
              durationMin: 20,
              content: 'Model strongly typed graphs, input types, and clean error unions.',
            },
            {
              title: 'Solving the N+1 Problem with DataLoader',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 15,
              content: 'Batch and cache per-request database lookups to keep GraphQL queries fast.',
            },
          ],
        },
        {
          title: 'Production API Patterns',
          lessons: [
            {
              title: 'Pagination, Rate Limiting & Query Depth Limits',
              videoUrl: 'https://www.youtube.com/embed/ZQL7tL2S0oQ',
              type: LessonType.VIDEO,
              durationMin: 17,
              content: 'Protect public APIs against expensive nested queries and abuse.',
            },
            {
              title: 'Integrating GraphQL & REST in Next.js',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 12,
              content: 'Choose the right client caching strategy for hybrid REST/GraphQL frontends.',
            },
          ],
        },
      ],
      quiz: {
        title: 'GraphQL & API Architecture Quiz',
        passingScore: 70,
        questions: [
          {
            question: 'What problem does DataLoader primarily solve in GraphQL servers?',
            options: ['CORS errors', 'The N+1 database query problem', 'JWT expiration', 'CSS bundling'],
            correctIndex: 1,
            explanation: 'DataLoader batches and deduplicates database lookups within a single request tick.',
          },
          {
            question: 'Which GraphQL operation is used to modify server-side data?',
            options: ['Query', 'Mutation', 'Fragment', 'Directive'],
            correctIndex: 1,
            explanation: 'Mutations represent write operations in GraphQL.',
          },
          {
            question: 'Why should production GraphQL APIs enforce query depth limits?',
            options: [
              'To prevent deeply nested malicious queries from exhausting server resources',
              'To speed up TypeScript compilation',
              'To enforce SQL joins',
              'GraphQL does not support nested queries',
            ],
            correctIndex: 0,
            explanation: 'Unbounded cyclic queries can cause denial-of-service if depth/complexity is not capped.',
          },
          {
            question: 'What is a key advantage of GraphQL over traditional REST?',
            options: [
              'Clients can request exactly the fields they need in a single round trip',
              'It requires no authentication',
              'It replaces relational databases',
              'It only works with Python',
            ],
            correctIndex: 0,
            explanation: 'GraphQL eliminates over-fetching and under-fetching by letting clients specify exact fields.',
          },
        ],
      },
    },
    {
      slug: 'docker-kubernetes-production-devops',
      title: 'Docker, Kubernetes & CI/CD for Production',
      shortDescription: 'Containerize full-stack apps with Docker, orchestrate clusters with Kubernetes, and automate CI/CD.',
      description:
        'Hands-on DevOps mastery: multi-stage Dockerfiles, Docker Compose networking, Kubernetes Deployments & Services, Linux administration, and GitHub Actions CI/CD pipelines.',
      category: 'Cloud & DevOps',
      level: CourseLevel.INTERMEDIATE,
      durationHours: 18.0,
      tags: ['docker', 'kubernetes', 'cicd', 'devops', 'linux'],
      instructorId: marcusId,
      skills: [
        { name: 'Docker', weight: 4 },
        { name: 'Kubernetes', weight: 4 },
        { name: 'CI/CD', weight: 4 },
        { name: 'Linux', weight: 4 },
      ],
      modules: [
        {
          title: 'Docker & Multi-Container Systems',
          lessons: [
            {
              title: 'Multi-Stage Dockerfiles & Image Optimization',
              videoUrl: 'https://www.youtube.com/embed/fqMOX6JJhGo',
              type: LessonType.VIDEO,
              durationMin: 22,
              content: 'Shrink Node.js and Python container images using alpine/slim bases and layer caching.',
            },
            {
              title: 'Docker Compose, Healthchecks & Persistent Volumes',
              videoUrl: 'https://www.youtube.com/embed/HG6yIjZapSA',
              type: LessonType.VIDEO,
              durationMin: 18,
              content: 'Orchestrate PostgreSQL, FastAPI, NestJS, and Next.js locally with service healthchecks.',
            },
          ],
        },
        {
          title: 'Kubernetes & CI/CD Pipelines',
          lessons: [
            {
              title: 'Pods, Deployments, Services & Ingress',
              videoUrl: 'https://www.youtube.com/embed/X48VuDVv0do',
              type: LessonType.VIDEO,
              durationMin: 25,
              content: 'Deploy zero-downtime rolling updates and horizontal pod autoscalers in Kubernetes.',
            },
            {
              title: 'Automated Build, Test & Deploy CI/CD Workflows',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 14,
              content: 'Automate linting, unit tests, container builds, and staging deployments on every pull request.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Docker, Kubernetes & CI/CD Assessment',
        passingScore: 70,
        questions: [
          {
            question: 'What is the main advantage of multi-stage Docker builds?',
            options: [
              'They allow running Windows inside Linux',
              'They keep final production images small and secure by excluding build tools',
              'They replace Kubernetes',
              'They automatically create PostgreSQL tables',
            ],
            correctIndex: 1,
            explanation: 'Multi-stage builds copy only compiled artifacts into the final runtime image.',
          },
          {
            question: 'In Kubernetes, which resource manages replica counts and zero-downtime rolling updates?',
            options: ['ConfigMap', 'Deployment', 'Secret', 'PersistentVolume'],
            correctIndex: 1,
            explanation: 'Deployments manage ReplicaSets and handle declarative rolling updates and rollbacks.',
          },
          {
            question: 'Why are Docker volumes used for PostgreSQL containers?',
            options: [
              'To increase CPU speed',
              'To persist database files outside the ephemeral container filesystem',
              'To expose port 5432 to the internet',
              'To compile TypeScript faster',
            ],
            correctIndex: 1,
            explanation: 'Volumes ensure data survives container restarts and recreations.',
          },
          {
            question: 'What does CI/CD stand for?',
            options: [
              'Container Isolation / Container Deployment',
              'Continuous Integration / Continuous Delivery (or Deployment)',
              'Cloud Infrastructure / Cloud Database',
              'Code Indexing / Code Debugging',
            ],
            correctIndex: 1,
            explanation: 'CI automates building and testing code changes; CD automates releasing them.',
          },
        ],
      },
    },
    {
      slug: 'aws-cloud-architecture-essentials',
      title: 'AWS Cloud Architecture & Linux Operations',
      shortDescription: 'Design highly available, secure cloud infrastructure on AWS with IAM, VPC, ECS, RDS, and Linux.',
      description:
        'Learn how to deploy full-stack platforms to AWS using managed PostgreSQL (RDS), containerized services (ECS/EKS), S3, CloudFront, and Linux server fundamentals.',
      category: 'Cloud & DevOps',
      level: CourseLevel.INTERMEDIATE,
      durationHours: 15.0,
      tags: ['aws', 'cloud', 'linux', 'devops'],
      instructorId: marcusId,
      skills: [
        { name: 'AWS', weight: 4 },
        { name: 'Linux', weight: 4 },
        { name: 'Docker', weight: 3 },
        { name: 'CI/CD', weight: 3 },
      ],
      modules: [
        {
          title: 'AWS Core Networking & Compute',
          lessons: [
            {
              title: 'VPCs, Subnets, Security Groups & IAM Least Privilege',
              videoUrl: 'https://www.youtube.com/embed/ulprqHHWlng',
              type: LessonType.VIDEO,
              durationMin: 21,
              content: 'Isolate databases in private subnets and lock down IAM roles using least-privilege policies.',
            },
            {
              title: 'Running Containers on ECS Fargate & Managed RDS',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 16,
              content: 'Deploy stateless APIs on Fargate connected to Multi-AZ PostgreSQL RDS instances.',
            },
          ],
        },
        {
          title: 'Linux Operations & Observability',
          lessons: [
            {
              title: 'Linux Process Management, Networking & Shell Automation',
              videoUrl: 'https://www.youtube.com/embed/sWbUDq4S6Y8',
              type: LessonType.VIDEO,
              durationMin: 19,
              content: 'Master systemd, permissions, SSH tunneling, and log inspection on Linux servers.',
            },
            {
              title: 'CloudWatch Metrics, Alerts & Auto-Scaling',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 12,
              content: 'Configure latency alarms and CPU-based auto-scaling policies.',
            },
          ],
        },
      ],
      quiz: {
        title: 'AWS Cloud & Linux Quiz',
        passingScore: 70,
        questions: [
          {
            question: 'Where should a production PostgreSQL RDS instance be placed inside an AWS VPC?',
            options: ['Public subnet with 0.0.0.0/0 open', 'Private subnet accessible only from application security groups', 'Inside an S3 bucket', 'Directly on CloudFront'],
            correctIndex: 1,
            explanation: 'Databases should live in private subnets to prevent direct public internet exposure.',
          },
          {
            question: 'What does the Principle of Least Privilege in IAM mean?',
            options: [
              'Give every user AdministratorAccess',
              'Grant only the minimum permissions required to perform a task',
              'Disable authentication inside VPCs',
              'Share root credentials across teams',
            ],
            correctIndex: 1,
            explanation: 'Least privilege limits the blast radius if credentials are compromised.',
          },
          {
            question: 'Which AWS service provides durable object storage for static assets and backups?',
            options: ['EC2', 'S3', 'RDS', 'Route 53'],
            correctIndex: 1,
            explanation: 'Amazon S3 (Simple Storage Service) is designed for 11 nines of object durability.',
          },
          {
            question: 'Which Linux command displays currently listening TCP sockets and ports?',
            options: ['chmod', 'ss -tulnp', 'mkdir', 'tar -xvf'],
            correctIndex: 1,
            explanation: 'ss -tulnp lists listening TCP/UDP sockets along with process info.',
          },
        ],
      },
    },
    {
      slug: 'system-design-scalable-architectures',
      title: 'System Design & Scalable Distributed Architectures',
      shortDescription: 'Design high-throughput systems with caching, load balancing, sharding, queues, and microservices.',
      description:
        'Prepare for senior engineering and architecture roles by designing real-world systems: recommendation pipelines, video streaming platforms, and resilient REST microservices.',
      category: 'Software Architecture',
      level: CourseLevel.ADVANCED,
      durationHours: 13.5,
      tags: ['system-design', 'architecture', 'microservices', 'scaling'],
      instructorId: marcusId,
      skills: [
        { name: 'System Design', weight: 5 },
        { name: 'PostgreSQL', weight: 3 },
        { name: 'REST APIs', weight: 4 },
        { name: 'Docker', weight: 3 },
      ],
      modules: [
        {
          title: 'Scaling Reads, Writes & Databases',
          lessons: [
            {
              title: 'Load Balancers, CDNs & Redis Caching Strategies',
              videoUrl: 'https://www.youtube.com/embed/xpDnVSmNFX0',
              type: LessonType.VIDEO,
              durationMin: 24,
              content: 'Learn cache-aside, write-through, TTL invalidation, and CDN edge caching.',
            },
            {
              title: 'Database Indexing, Read Replicas & Partitioning',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 18,
              content: 'Optimize PostgreSQL queries with B-Tree indexes and scale read-heavy workloads.',
            },
          ],
        },
        {
          title: 'Microservices & Event-Driven Design',
          lessons: [
            {
              title: 'Service Boundaries, Circuit Breakers & Fallbacks',
              videoUrl: 'https://www.youtube.com/embed/CdBtNQZH8a4',
              type: LessonType.VIDEO,
              durationMin: 20,
              content: 'Prevent cascading failures when downstream microservices (like AI engines) experience latency.',
            },
            {
              title: 'Case Study: Designing an AI Learning Platform',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 15,
              content: 'Walk through separating transactional NestJS APIs from Python ML scoring microservices.',
            },
          ],
        },
      ],
      quiz: {
        title: 'System Design Architecture Quiz',
        passingScore: 70,
        questions: [
          {
            question: 'What is the primary role of a Circuit Breaker pattern in microservices?',
            options: [
              'To encrypt passwords',
              'To stop calling a failing downstream service and return a fallback quickly',
              'To minify frontend CSS',
              'To replace SQL indexes',
            ],
            correctIndex: 1,
            explanation: 'Circuit breakers prevent cascading timeouts by failing fast and triggering fallbacks.',
          },
          {
            question: 'Which strategy best scales a read-heavy PostgreSQL workload?',
            options: ['Removing all indexes', 'Adding read replicas and an in-memory cache layer', 'Disabling connection pooling', 'Storing JSON in localStorage'],
            correctIndex: 1,
            explanation: 'Read replicas distribute SELECT traffic while caching avoids hitting the DB for hot keys.',
          },
          {
            question: 'Why separate a Python ML recommendation service from a Node.js core API?',
            options: [
              'Independent scaling and access to Python ML libraries (NumPy, Scikit-Learn)',
              'Node.js cannot make HTTP requests',
              'PostgreSQL only supports Python',
              'To increase network latency',
            ],
            correctIndex: 0,
            explanation: 'Polyglot microservices let each tier use its best ecosystem and scale independently.',
          },
          {
            question: 'What does a CDN (Content Delivery Network) primarily improve?',
            options: ['SQL join speed', 'Static asset delivery latency via geographically distributed edge nodes', 'JWT signing speed', 'Unit test coverage'],
            correctIndex: 1,
            explanation: 'CDNs cache static content close to end users worldwide.',
          },
        ],
      },
    },
    {
      slug: 'applied-machine-learning-python-sklearn',
      title: 'Applied Machine Learning & Recommender Systems',
      shortDescription: 'Build real ML models and hybrid recommendation engines with Python, Pandas, NumPy, and Scikit-Learn.',
      description:
        'Hands-on machine learning course covering feature engineering, TF-IDF vectorization, cosine similarity, collaborative filtering, classification, and serving models via FastAPI.',
      category: 'AI & Machine Learning',
      level: CourseLevel.INTERMEDIATE,
      durationHours: 19.0,
      tags: ['python', 'machine-learning', 'scikit-learn', 'tfidf', 'recommender'],
      instructorId: priyaId,
      skills: [
        { name: 'Python', weight: 4 },
        { name: 'Machine Learning', weight: 4 },
        { name: 'Scikit-Learn', weight: 5 },
        { name: 'Pandas', weight: 4 },
        { name: 'NumPy', weight: 4 },
      ],
      modules: [
        {
          title: 'ML Foundations & Feature Engineering',
          lessons: [
            {
              title: 'Data Preparation with Pandas & NumPy Pipelines',
              videoUrl: 'https://www.youtube.com/embed/7eh4d6sabA0',
              type: LessonType.VIDEO,
              durationMin: 22,
              content: 'Clean datasets, build user-item pivot tables, and vectorize numerical and text features.',
            },
            {
              title: 'TF-IDF & Cosine Similarity for Content-Based Filtering',
              videoUrl: 'https://www.youtube.com/embed/nKW8Ndu7Mjw',
              type: LessonType.VIDEO,
              durationMin: 24,
              content: 'Convert course descriptions and skills into TF-IDF vectors and rank similar items with cosine similarity.',
            },
          ],
        },
        {
          title: 'Collaborative Filtering & Hybrid Systems',
          lessons: [
            {
              title: 'User-Item Matrices & Collaborative Filtering',
              videoUrl: 'https://www.youtube.com/embed/ZspR5PZemcs',
              type: LessonType.VIDEO,
              durationMin: 20,
              content: 'Compute user-user similarity and predict unseen course affinity while handling cold-start users.',
            },
            {
              title: 'Combining Content, Collaborative & Skill-Gap Scores',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 15,
              content: 'Normalize heterogeneous model signals and blend them into explainable hybrid recommendations.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Applied Machine Learning & Recommenders Quiz',
        passingScore: 70,
        questions: [
          {
            question: 'What does TF-IDF stand for in NLP and content-based recommenders?',
            options: [
              'Tensor Flow - Indexed Data Format',
              'Term Frequency - Inverse Document Frequency',
              'Tree Feature - Internal Decision Factor',
              'Total Frequency - Independent Data Fit',
            ],
            correctIndex: 1,
            explanation: 'TF-IDF weights terms higher when they appear frequently in a document but rarely across the full corpus.',
          },
          {
            question: 'What is the "cold-start problem" in collaborative filtering?',
            options: [
              'Servers taking long to boot',
              'Difficulty making collaborative predictions for new users or items with no interaction history',
              'Overfitting decision trees',
              'Running out of GPU memory',
            ],
            correctIndex: 1,
            explanation: 'Without past interactions, pure collaborative filtering cannot find similar neighbors, so hybrid systems fall back to content and popularity signals.',
          },
          {
            question: 'What is the range of cosine similarity for non-negative TF-IDF vectors?',
            options: ['-100 to 100', '0 to 1', '-1 to 0', '1 to infinity'],
            correctIndex: 1,
            explanation: 'Since TF-IDF weights are non-negative, cosine similarity lies between 0 (orthogonal) and 1 (identical direction).',
          },
          {
            question: 'Why do production platforms often use a Hybrid Recommender?',
            options: [
              'It combines strengths of content-based and collaborative filtering while mitigating cold-start limitations',
              'It avoids using Python',
              'It eliminates the need for a database',
              'It guarantees 100% accuracy on every user',
            ],
            correctIndex: 0,
            explanation: 'Hybrid models leverage both item metadata and community behavior for more accurate, resilient recommendations.',
          },
        ],
      },
    },
    {
      slug: 'deep-learning-neural-networks-python',
      title: 'Deep Learning & Neural Networks in Python',
      shortDescription: 'Master neural networks, backpropagation, CNNs, and Transformer architectures for real-world AI.',
      description:
        'Build and train deep learning models from scratch and with modern frameworks for NLP, embeddings, and computer vision tasks.',
      category: 'AI & Machine Learning',
      level: CourseLevel.ADVANCED,
      durationHours: 22.0,
      tags: ['deep-learning', 'neural-networks', 'ai', 'python'],
      instructorId: priyaId,
      skills: [
        { name: 'Deep Learning', weight: 5 },
        { name: 'Machine Learning', weight: 4 },
        { name: 'Python', weight: 4 },
        { name: 'NumPy', weight: 4 },
      ],
      modules: [
        {
          title: 'Neural Network Mechanics',
          lessons: [
            {
              title: 'Perceptrons, Activation Functions & Backpropagation',
              videoUrl: 'https://www.youtube.com/embed/aircAruvnKk',
              type: LessonType.VIDEO,
              durationMin: 25,
              content: 'Understand forward passes, ReLU/Softmax activations, loss gradients, and Adam optimization.',
            },
            {
              title: 'Regularization, Dropout & Batch Normalization',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 16,
              content: 'Prevent overfitting and stabilize deep network training.',
            },
          ],
        },
        {
          title: 'Modern Architectures: CNNs & Transformers',
          lessons: [
            {
              title: 'Self-Attention & Transformer Embeddings',
              videoUrl: 'https://www.youtube.com/embed/wjZofJX0v4M',
              type: LessonType.VIDEO,
              durationMin: 26,
              content: 'Learn how self-attention powers modern semantic search and LLMs.',
            },
            {
              title: 'Evaluating & Exporting Models for Inference',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 14,
              content: 'Measure precision/recall, latency budgets, and batch inference.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Deep Learning Foundations Quiz',
        passingScore: 70,
        questions: [
          {
            question: 'What is the purpose of Dropout during neural network training?',
            options: [
              'Increase training set size',
              'Randomly zero activations to reduce overfitting',
              'Convert images to CSV',
              'Replace backpropagation',
            ],
            correctIndex: 1,
            explanation: 'Dropout prevents co-adaptation of neurons and acts as a strong regularizer.',
          },
          {
            question: 'Which activation function outputs a probability distribution across mutually exclusive classes?',
            options: ['ReLU', 'Softmax', 'Linear', 'Step'],
            correctIndex: 1,
            explanation: 'Softmax exponentiates and normalizes logits so they sum to 1.',
          },
          {
            question: 'What mechanism allows Transformers to weigh the importance of different tokens in a sequence?',
            options: ['Max Pooling', 'Self-Attention', 'K-Means', 'SQL Join'],
            correctIndex: 1,
            explanation: 'Self-attention computes query-key compatibility scores across sequence positions.',
          },
          {
            question: 'What algorithm computes gradients of the loss with respect to network weights?',
            options: ['Bubble Sort', 'Backpropagation', 'Binary Search', 'Dijkstra'],
            correctIndex: 1,
            explanation: 'Backpropagation applies the chain rule from output loss backward through each layer.',
          },
        ],
      },
    },
    {
      slug: 'fastapi-ai-microservices-python',
      title: 'FastAPI for High-Performance AI Microservices',
      shortDescription: 'Wrap Python ML models in fast, typed, async REST APIs with FastAPI, Pydantic, and Pytest.',
      description:
        'Learn how to productionize Scikit-Learn and Pandas pipelines as clean FastAPI microservices with Pydantic validation, OpenAPI docs, Pytest suites, and Docker.',
      category: 'AI & Machine Learning',
      level: CourseLevel.INTERMEDIATE,
      durationHours: 12.0,
      tags: ['fastapi', 'python', 'microservices', 'mlops'],
      instructorId: priyaId,
      skills: [
        { name: 'FastAPI', weight: 5 },
        { name: 'Python', weight: 4 },
        { name: 'REST APIs', weight: 4 },
        { name: 'Docker', weight: 3 },
      ],
      modules: [
        {
          title: 'FastAPI & Pydantic Core',
          lessons: [
            {
              title: 'Typed Endpoints, Pydantic Schemas & OpenAPI Docs',
              videoUrl: 'https://www.youtube.com/embed/0sOvCWFmrtA',
              type: LessonType.VIDEO,
              durationMin: 20,
              content: 'Design clean request/response contracts with Pydantic v2 and automatic Swagger documentation.',
            },
            {
              title: 'Serving Scikit-Learn & Pandas Models with Low Latency',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 15,
              content: 'Structure stateless scoring services and avoid blocking the event loop.',
            },
          ],
        },
        {
          title: 'Testing & Containerizing FastAPI',
          lessons: [
            {
              title: 'Automated Testing with Pytest & TestClient',
              videoUrl: 'https://www.youtube.com/embed/tLKKmouUams',
              type: LessonType.VIDEO,
              durationMin: 16,
              content: 'Write deterministic unit and endpoint tests for ML APIs.',
            },
            {
              title: 'Packaging FastAPI with Uvicorn & Docker',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 12,
              content: 'Build slim Python Docker images with healthchecks.',
            },
          ],
        },
      ],
      quiz: {
        title: 'FastAPI Microservices Quiz',
        passingScore: 70,
        questions: [
          {
            question: 'Which library does FastAPI use for automatic request/response validation and serialization?',
            options: ['Jinja2', 'Pydantic', 'BeautifulSoup', 'Matplotlib'],
            correctIndex: 1,
            explanation: 'FastAPI leverages Pydantic models for strict runtime validation and OpenAPI schema generation.',
          },
          {
            question: 'Which ASGI server is commonly used to run FastAPI in production?',
            options: ['Uvicorn', 'Apache PHP', 'Tomcat', 'IIS'],
            correctIndex: 0,
            explanation: 'Uvicorn is a fast ASGI server built on uvloop/httptools.',
          },
          {
            question: 'At which URL does FastAPI automatically serve interactive Swagger UI documentation by default?',
            options: ['/swagger.html', '/docs', '/graphql', '/admin'],
            correctIndex: 1,
            explanation: 'FastAPI exposes Swagger UI at /docs and ReDoc at /redoc.',
          },
          {
            question: 'Which FastAPI utility lets you test endpoints in Pytest without starting an external server?',
            options: ['TestClient', 'BrowserDriver', 'CurlRunner', 'MockDB'],
            correctIndex: 0,
            explanation: 'fastapi.testclient.TestClient executes ASGI requests directly in memory.',
          },
        ],
      },
    },
    {
      slug: 'python-data-science-analytics-bootcamp',
      title: 'Python Data Science, Statistics & Visualization',
      shortDescription: 'Analyze datasets, run statistical hypothesis tests, and build clear dashboards with Python and Pandas.',
      description:
        'A complete foundation for Data Scientists: exploratory data analysis with Pandas and NumPy, probability & statistics, and storytelling with data visualizations.',
      category: 'Data Science',
      level: CourseLevel.BEGINNER,
      durationHours: 16.5,
      tags: ['data-science', 'python', 'pandas', 'statistics', 'visualization'],
      instructorId: priyaId,
      skills: [
        { name: 'Python', weight: 4 },
        { name: 'Pandas', weight: 5 },
        { name: 'NumPy', weight: 4 },
        { name: 'Statistics', weight: 4 },
        { name: 'Data Visualization', weight: 4 },
      ],
      modules: [
        {
          title: 'Pandas & NumPy Data Wrangling',
          lessons: [
            {
              title: 'DataFrames, Grouping, Pivot Tables & Missing Values',
              videoUrl: 'https://www.youtube.com/embed/vmEHCJofslg',
              type: LessonType.VIDEO,
              durationMin: 22,
              content: 'Transform messy tabular records into clean analytical tables.',
            },
            {
              title: 'Vectorized Math & Matrix Operations with NumPy',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 15,
              content: 'Replace slow Python loops with fast NumPy array broadcasting.',
            },
          ],
        },
        {
          title: 'Statistics & Visual Storytelling',
          lessons: [
            {
              title: 'Distributions, Confidence Intervals & Hypothesis Testing',
              videoUrl: 'https://www.youtube.com/embed/xxpc-HPKN28',
              type: LessonType.VIDEO,
              durationMin: 20,
              content: 'Apply p-values, A/B testing, and correlation analysis accurately.',
            },
            {
              title: 'Designing Executive Data Visualizations',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 14,
              content: 'Choose the right chart type (bar, radar, line, scatter) for business decisions.',
            },
          ],
        },
      ],
      quiz: {
        title: 'Data Science & Statistics Quiz',
        passingScore: 70,
        questions: [
          {
            question: 'Which Pandas method reshapes long interaction logs into a user-by-course matrix?',
            options: ['df.pivot_table()', 'df.head()', 'df.dtypes', 'df.to_csv()'],
            correctIndex: 0,
            explanation: 'pivot_table aggregates values across specified row and column indices.',
          },
          {
            question: 'Why is NumPy vectorization much faster than Python for-loops?',
            options: [
              'NumPy runs compiled C/BLAS routines over contiguous typed memory buffers',
              'NumPy skips floating-point math',
              'Python loops cannot add numbers',
              'NumPy uses SQL internally',
            ],
            correctIndex: 0,
            explanation: 'Vectorized NumPy operations avoid Python bytecode interpreter overhead.',
          },
          {
            question: 'In an A/B test, what does a p-value below 0.05 typically indicate?',
            options: [
              'The test failed to run',
              'The observed difference is statistically unlikely under the null hypothesis',
              '5% of the data is missing',
              'The model is 95% overfit',
            ],
            correctIndex: 1,
            explanation: 'A p-value < 0.05 is the standard threshold to reject the null hypothesis.',
          },
          {
            question: 'Which chart is best suited for comparing a learner’s current vs required skill levels across 6-8 competencies?',
            options: ['Pie Chart', 'Radar Chart or Grouped Bar Chart', 'Single KPI Card', 'Word Cloud'],
            correctIndex: 1,
            explanation: 'Radar and grouped bar charts clearly show multi-axis gaps between target and current proficiency.',
          },
        ],
      },
    },
    {
      slug: 'sql-postgresql-data-analytics',
      title: 'SQL & PostgreSQL for Analytics & Engineering',
      shortDescription: 'Master complex SQL joins, window functions, CTEs, query plans, and PostgreSQL schema design.',
      description:
        'Write fast, readable SQL queries for product analytics, reporting dashboards, and backend application engineering using PostgreSQL.',
      category: 'Data Science',
      level: CourseLevel.BEGINNER,
      durationHours: 11.5,
      tags: ['sql', 'postgresql', 'analytics', 'database'],
      instructorId: sarahId,
      skills: [
        { name: 'SQL', weight: 5 },
        { name: 'PostgreSQL', weight: 4 },
        { name: 'Data Visualization', weight: 3 },
      ],
      modules: [
        {
          title: 'Analytical SQL Mastery',
          lessons: [
            {
              title: 'Joins, Aggregations & Common Table Expressions (CTEs)',
              videoUrl: 'https://www.youtube.com/embed/HXV3zeQKqGY',
              type: LessonType.VIDEO,
              durationMin: 20,
              content: 'Structure multi-step analytics queries cleanly with WITH clauses and LEFT/INNER joins.',
            },
            {
              title: 'Window Functions: ROW_NUMBER, RANK & Rolling Averages',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 16,
              content: 'Compute leaderboards, retention cohorts, and moving averages without collapsing rows.',
            },
          ],
        },
        {
          title: 'PostgreSQL Performance & Indexing',
          lessons: [
            {
              title: 'Reading EXPLAIN ANALYZE & Designing Indexes',
              videoUrl: 'https://www.youtube.com/embed/qw--VYLpxG4',
              type: LessonType.VIDEO,
              durationMin: 19,
              content: 'Diagnose sequential scans and accelerate filters with targeted composite indexes.',
            },
            {
              title: 'Transactions, Constraints & Data Integrity',
              videoUrl: null,
              type: LessonType.ARTICLE,
              durationMin: 12,
              content: 'Use ACID transactions and foreign keys to keep application data consistent.',
            },
          ],
        },
      ],
      quiz: {
        title: 'SQL & PostgreSQL Mastery Quiz',
        passingScore: 70,
        questions: [
          {
            question: 'Which SQL clause filters rows AFTER a GROUP BY aggregation is computed?',
            options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'],
            correctIndex: 1,
            explanation: 'WHERE filters individual rows before grouping; HAVING filters grouped aggregates.',
          },
          {
            question: 'What distinguishes a SQL Window Function from a standard GROUP BY aggregate?',
            options: [
              'Window functions delete duplicate rows',
              'Window functions compute values across related rows while preserving each individual row',
              'Window functions only work in NoSQL',
              'Window functions cannot use ORDER BY',
            ],
            correctIndex: 1,
            explanation: 'OVER (PARTITION BY ... ORDER BY ...) computes rolling/ranked values per row.',
          },
          {
            question: 'Which PostgreSQL command shows the actual execution plan and timing of a query?',
            options: ['SHOW PLAN', 'EXPLAIN ANALYZE', 'DESCRIBE TABLE', 'VACUUM FULL'],
            correctIndex: 1,
            explanation: 'EXPLAIN ANALYZE executes the query and reports actual row counts and timings per node.',
          },
          {
            question: 'What does ACID stand for in relational database transactions?',
            options: [
              'Async, Cached, Indexed, Distributed',
              'Atomicity, Consistency, Isolation, Durability',
              'Automated, Compiled, Integrated, Deployed',
              'Access, Control, Identity, Data',
            ],
            correctIndex: 1,
            explanation: 'ACID guarantees reliable transaction processing even in the event of crashes or concurrency.',
          },
        ],
      },
    },
  ];

  const courseMap = new Map<string, { id: string; lessonIds: string[]; quizId: string }>();

  for (const c of coursesData) {
    let course = await prisma.course.findUnique({
      where: { slug: c.slug },
      include: {
        modules: { include: { lessons: { orderBy: { order: 'asc' } } }, orderBy: { order: 'asc' } },
        quizzes: true,
      },
    });

    if (!course) {
      course = await prisma.course.create({
        data: {
          slug: c.slug,
          title: c.title,
          shortDescription: c.shortDescription,
          description: c.description,
          category: c.category,
          level: c.level,
          status: CourseStatus.PUBLISHED,
          durationHours: c.durationHours,
          tags: c.tags,
          instructorId: c.instructorId,
          courseSkills: {
            create: c.skills
              .filter((s) => skillMap.has(s.name))
              .map((s) => ({ skillId: skillMap.get(s.name)!, weight: s.weight })),
          },
          modules: {
            create: c.modules.map((m, mIdx) => ({
              title: m.title,
              order: mIdx + 1,
              lessons: {
                create: m.lessons.map((l, lIdx) => ({
                  title: l.title,
                  content: l.content,
                  videoUrl: l.videoUrl,
                  type: l.type,
                  durationMin: l.durationMin,
                  order: lIdx + 1,
                })),
              },
            })),
          },
          quizzes: {
            create: [
              {
                title: c.quiz.title,
                description: `Test your mastery of ${c.title}. Score at least ${c.quiz.passingScore}% to pass.`,
                passingScore: c.quiz.passingScore,
                questions: {
                  create: c.quiz.questions.map((q, qIdx) => ({
                    question: q.question,
                    options: q.options,
                    correctIndex: q.correctIndex,
                    explanation: q.explanation,
                    order: qIdx + 1,
                  })),
                },
              },
            ],
          },
        },
        include: {
          modules: { include: { lessons: { orderBy: { order: 'asc' } } }, orderBy: { order: 'asc' } },
          quizzes: true,
        },
      });
    }

    const lessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    courseMap.set(c.slug, {
      id: course.id,
      lessonIds,
      quizId: course.quizzes[0]?.id ?? '',
    });
  }

  // 5. Seed User Skills for Alex (Demo Student) so Skill-Gap Analyzer shows realistic Acquired/Partial/Missing
  const alexId = userMap.get('alex.student@skillpath.ai')!;
  const alexInitialSkills = [
    { name: 'TypeScript', proficiency: 4, source: 'COURSE_COMPLETED' },
    { name: 'React', proficiency: 4, source: 'COURSE_COMPLETED' },
    { name: 'Next.js', proficiency: 3, source: 'COURSE_COMPLETED' },
    { name: 'Tailwind CSS', proficiency: 4, source: 'COURSE_COMPLETED' },
    { name: 'Node.js', proficiency: 2, source: 'SELF' }, // Partial (required 4)
    { name: 'PostgreSQL', proficiency: 1, source: 'SELF' }, // Partial (required 3)
    // Missing for Full-Stack: NestJS, Docker, System Design, CI/CD
  ];

  for (const s of alexInitialSkills) {
    const skillId = skillMap.get(s.name);
    if (!skillId) continue;
    await prisma.userSkill.upsert({
      where: { userId_skillId: { userId: alexId, skillId } },
      update: { proficiency: s.proficiency, source: s.source },
      create: { userId: alexId, skillId, proficiency: s.proficiency, source: s.source },
    });
  }

  // 6. Enrollments, Lesson Progress, Quiz Attempts, Certificates & Reviews (powers Collaborative Filtering!)
  const enrollmentPlans: Array<{
    email: string;
    slug: string;
    completedCount: number; // -1 means all lessons
    quizScore?: number;
    rating?: number;
    comment?: string;
    certCode?: string;
  }> = [
    // Alex Morgan (Demo Student)
    {
      email: 'alex.student@skillpath.ai',
      slug: 'modern-react-nextjs-mastery',
      completedCount: -1,
      quizScore: 100,
      rating: 5,
      comment: 'Crystal clear App Router patterns and practical TypeScript examples!',
      certCode: 'SP-2026-ALEX01',
    },
    {
      email: 'alex.student@skillpath.ai',
      slug: 'typescript-fundamentals-to-advanced',
      completedCount: 3,
      rating: 5,
      comment: 'Loved the generics and utility types module.',
    },
    {
      email: 'alex.student@skillpath.ai',
      slug: 'sql-postgresql-data-analytics',
      completedCount: 1,
    },
    // Maya Lin (Similar Full-Stack peer -> also took NestJS, Docker, System Design!)
    {
      email: 'maya.lin@skillpath.ai',
      slug: 'modern-react-nextjs-mastery',
      completedCount: -1,
      quizScore: 100,
      rating: 5,
      comment: 'Best React + Next.js course I have taken.',
      certCode: 'SP-2026-MAYA01',
    },
    {
      email: 'maya.lin@skillpath.ai',
      slug: 'nestjs-postgresql-enterprise-apis',
      completedCount: -1,
      quizScore: 100,
      rating: 5,
      comment: 'Production-ready NestJS architecture with Prisma and RBAC.',
      certCode: 'SP-2026-MAYA02',
    },
    {
      email: 'maya.lin@skillpath.ai',
      slug: 'docker-kubernetes-production-devops',
      completedCount: 3,
      rating: 5,
      comment: 'Multi-stage Docker builds and Compose healthchecks clicked immediately.',
    },
    {
      email: 'maya.lin@skillpath.ai',
      slug: 'system-design-scalable-architectures',
      completedCount: 2,
      rating: 4,
      comment: 'Great real-world architecture case studies.',
    },
    // David Kim (AI / ML track)
    {
      email: 'david.kim@skillpath.ai',
      slug: 'python-data-science-analytics-bootcamp',
      completedCount: -1,
      quizScore: 100,
      rating: 5,
      comment: 'Solid Pandas and statistics foundation.',
      certCode: 'SP-2026-DAVI01',
    },
    {
      email: 'david.kim@skillpath.ai',
      slug: 'applied-machine-learning-python-sklearn',
      completedCount: -1,
      quizScore: 75,
      rating: 5,
      comment: 'Loved building TF-IDF and hybrid recommenders from scratch!',
      certCode: 'SP-2026-DAVI02',
    },
    {
      email: 'david.kim@skillpath.ai',
      slug: 'fastapi-ai-microservices-python',
      completedCount: 3,
      rating: 5,
      comment: 'Makes deploying Scikit-Learn APIs effortless.',
    },
    // Elena Rossi (Backend + Cloud/DevOps peer -> shares React/NestJS/Docker/AWS)
    {
      email: 'elena.rossi@skillpath.ai',
      slug: 'modern-react-nextjs-mastery',
      completedCount: 3,
      rating: 4,
      comment: 'Very clear frontend architecture.',
    },
    {
      email: 'elena.rossi@skillpath.ai',
      slug: 'nestjs-postgresql-enterprise-apis',
      completedCount: -1,
      quizScore: 100,
      rating: 5,
      comment: 'Excellent NestJS + PostgreSQL guide.',
      certCode: 'SP-2026-ELEN01',
    },
    {
      email: 'elena.rossi@skillpath.ai',
      slug: 'docker-kubernetes-production-devops',
      completedCount: -1,
      quizScore: 100,
      rating: 5,
      comment: 'Hands-on Kubernetes & CI/CD lessons.',
      certCode: 'SP-2026-ELEN02',
    },
    {
      email: 'elena.rossi@skillpath.ai',
      slug: 'aws-cloud-architecture-essentials',
      completedCount: 2,
      rating: 5,
      comment: 'Practical VPC and ECS Fargate patterns.',
    },
    // Omar Hassan (Data Science)
    {
      email: 'omar.hassan@skillpath.ai',
      slug: 'sql-postgresql-data-analytics',
      completedCount: -1,
      quizScore: 100,
      rating: 5,
      comment: 'Window functions and EXPLAIN ANALYZE were super helpful.',
      certCode: 'SP-2026-OMAR01',
    },
    {
      email: 'omar.hassan@skillpath.ai',
      slug: 'python-data-science-analytics-bootcamp',
      completedCount: 3,
      rating: 4,
      comment: 'Clear explanations of statistical testing.',
    },
    {
      email: 'omar.hassan@skillpath.ai',
      slug: 'applied-machine-learning-python-sklearn',
      completedCount: 2,
      rating: 5,
      comment: 'Practical ML examples.',
    },
    // Chloe Wright (Frontend)
    {
      email: 'chloe.wright@skillpath.ai',
      slug: 'modern-react-nextjs-mastery',
      completedCount: -1,
      quizScore: 100,
      rating: 5,
      comment: 'Tailwind + Next.js App Router explained cleanly.',
      certCode: 'SP-2026-CHLO01',
    },
    {
      email: 'chloe.wright@skillpath.ai',
      slug: 'typescript-fundamentals-to-advanced',
      completedCount: -1,
      quizScore: 75,
      rating: 5,
      comment: 'Finally feel confident with TypeScript generics.',
      certCode: 'SP-2026-CHLO02',
    },
    {
      email: 'chloe.wright@skillpath.ai',
      slug: 'graphql-modern-api-design',
      completedCount: 2,
      rating: 4,
      comment: 'Great comparison of REST vs GraphQL.',
    },
  ];

  for (const plan of enrollmentPlans) {
    const userId = userMap.get(plan.email);
    const courseInfo = courseMap.get(plan.slug);
    if (!userId || !courseInfo) continue;

    const totalLessons = courseInfo.lessonIds.length;
    const targetCompleted =
      plan.completedCount === -1 ? totalLessons : Math.min(plan.completedCount, totalLessons);
    const progressPercent = totalLessons > 0 ? Math.round((targetCompleted / totalLessons) * 100) : 0;
    const isCompleted = progressPercent === 100 && (plan.quizScore ?? 0) >= 70;

    await prisma.enrollment.upsert({
      where: { userId_courseId: { userId, courseId: courseInfo.id } },
      update: {
        progressPercent,
        completedAt: isCompleted ? new Date() : null,
      },
      create: {
        userId,
        courseId: courseInfo.id,
        progressPercent,
        completedAt: isCompleted ? new Date() : null,
      },
    });

    for (let i = 0; i < targetCompleted; i++) {
      const lessonId = courseInfo.lessonIds[i];
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId, lessonId } },
        update: { completed: true, completedAt: new Date() },
        create: { userId, lessonId, completed: true, completedAt: new Date(), watchedSeconds: 600 },
      });
    }

    if (plan.quizScore !== undefined && courseInfo.quizId) {
      const existingAttempt = await prisma.quizAttempt.findFirst({
        where: { userId, quizId: courseInfo.quizId },
      });
      if (!existingAttempt) {
        await prisma.quizAttempt.create({
          data: {
            userId,
            quizId: courseInfo.quizId,
            score: plan.quizScore,
            passed: plan.quizScore >= 70,
            answers: {},
          },
        });
      }
    }

    if (plan.rating) {
      await prisma.review.upsert({
        where: { userId_courseId: { userId, courseId: courseInfo.id } },
        update: { rating: plan.rating, comment: plan.comment },
        create: { userId, courseId: courseInfo.id, rating: plan.rating, comment: plan.comment },
      });
    }

    if (isCompleted && plan.certCode) {
      await prisma.certificate.upsert({
        where: { userId_courseId: { userId, courseId: courseInfo.id } },
        update: {},
        create: {
          userId,
          courseId: courseInfo.id,
          certificateCode: plan.certCode,
        },
      });
    }
  }

  console.log('SkillPath AI database seed completed successfully!');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
