export type Role = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';
export type CourseLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type CourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface Skill {
  id: string;
  name: string;
  category: string;
  weight?: number;
}

export interface UserSkill {
  id: string;
  skillId: string;
  proficiency: number;
  source: string;
  skill: Skill;
}

export interface CareerPathSummary {
  id: string;
  title: string;
  slug: string;
  description: string;
  averageSalary?: string | null;
  demandLevel: string;
  targetUserCount?: number;
  requiredSkills?: Array<{
    skillId: string;
    name: string;
    category: string;
    requiredLevel: number;
    importance: string;
  }>;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  bio?: string | null;
  avatarUrl?: string | null;
  targetCareerId?: string | null;
  targetCareer?: CareerPathSummary | null;
  userSkills?: UserSkill[];
  createdAt?: string;
  _count?: {
    enrollments: number;
    certificates: number;
    coursesCreated: number;
  };
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  content: string;
  videoUrl?: string | null;
  type: 'VIDEO' | 'ARTICLE';
  durationMin: number;
  order: number;
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  order: number;
  lessons: Lesson[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  order: number;
  correctIndex?: number;
  explanation?: string;
}

export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  passingScore: number;
  questionCount?: number;
  questions: QuizQuestion[];
}

export interface Review {
  id: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
  user: { id: string; name: string };
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: string;
  level: CourseLevel;
  status: CourseStatus;
  thumbnailUrl?: string | null;
  durationHours: number;
  tags: string[];
  createdAt?: string;
  instructor: { id: string; name: string; email?: string; bio?: string | null };
  skills: Skill[];
  avgRating: number;
  reviewCount: number;
  enrollmentCount: number;
  lessonCount: number;
  quizCount: number;
  modules?: CourseModule[];
  quizzes?: Quiz[];
  reviews?: Review[];
  enrollment?: {
    id: string;
    progressPercent: number;
    completedAt?: string | null;
  } | null;
}

export interface ScoreBreakdown {
  contentScore: number;
  collaborativeScore: number;
  skillGapScore: number;
  popularityScore: number;
}

export interface RecommendationItem {
  courseId: string;
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
  coveredMissingSkills: string[];
  gapClosurePercent: number;
  course: Course;
}

export interface RecommendationEnvelope {
  source: 'ai-service' | 'fallback';
  algorithm: string;
  recommendations: RecommendationItem[];
}

export interface Certificate {
  id: string;
  userId: string;
  courseId: string;
  certificateCode: string;
  issuedAt: string;
  user?: { id: string; name: string; email?: string };
  course?: {
    id: string;
    title: string;
    category: string;
    level: CourseLevel;
    durationHours: number;
    instructor: { name: string };
    courseSkills?: Array<{ skill: Skill }>;
  };
}

export interface SkillGapItem {
  skillId: string;
  name: string;
  category: string;
  importance: string;
  requiredLevel: number;
  currentLevel: number;
  gap: number;
  status: 'ACQUIRED' | 'PARTIAL' | 'MISSING';
  source: string | null;
}

export interface SkillGapResponse {
  career: CareerPathSummary;
  isSelectedGoal: boolean;
  readinessPercent: number;
  summary: {
    totalRequired: number;
    acquiredCount: number;
    partialCount: number;
    missingCount: number;
  };
  skillsBreakdown: SkillGapItem[];
  recommendedCourses: RecommendationItem[];
  recommendationSource: string;
  recommendationAlgorithm: string;
}
