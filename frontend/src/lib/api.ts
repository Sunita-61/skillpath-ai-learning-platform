import axios from 'axios';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('skillpath_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      typeof window !== 'undefined' &&
      error?.response?.status === 401 &&
      !String(error?.config?.url || '').includes('/auth/login') &&
      !String(error?.config?.url || '').includes('/auth/register')
    ) {
      localStorage.removeItem('skillpath_token');
    }
    return Promise.reject(error);
  },
);

export const authApi = {
  register: (data: {
    name: string;
    email: string;
    password: string;
    role?: 'STUDENT' | 'INSTRUCTOR';
    skillIds?: string[];
  }) => api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const usersApi = {
  listSkills: () => api.get('/skills'),
  createSkill: (data: { name: string; category: string }) => api.post('/skills', data),
  updateProfile: (data: { name?: string; bio?: string }) => api.patch('/users/me', data),
  updateMySkills: (skills: Array<{ skillId: string; proficiency: number }>) =>
    api.put('/users/me/skills', { skills }),
  listUsers: () => api.get('/users'),
  updateUserRole: (id: string, role: string) => api.patch(`/users/${id}/role`, { role }),
};

export const coursesApi = {
  list: (params?: Record<string, string | number | undefined>) =>
    api.get('/courses', { params }),
  categories: () => api.get('/courses/categories'),
  instructorMine: () => api.get('/courses/instructor/mine'),
  getOne: (id: string) => api.get(`/courses/${id}`),
  create: (data: any) => api.post('/courses', data),
  update: (id: string, data: any) => api.patch(`/courses/${id}`, data),
  remove: (id: string) => api.delete(`/courses/${id}`),
  addModule: (courseId: string, data: { title: string }) =>
    api.post(`/courses/${courseId}/modules`, data),
  deleteModule: (courseId: string, moduleId: string) =>
    api.delete(`/courses/${courseId}/modules/${moduleId}`),
  addLesson: (
    courseId: string,
    moduleId: string,
    data: { title: string; content: string; videoUrl?: string; type?: string; durationMin?: number },
  ) => api.post(`/courses/${courseId}/modules/${moduleId}/lessons`, data),
  deleteLesson: (courseId: string, lessonId: string) =>
    api.delete(`/courses/${courseId}/lessons/${lessonId}`),
  addReview: (courseId: string, data: { rating: number; comment?: string }) =>
    api.post(`/courses/${courseId}/reviews`, data),
};

export const enrollmentsApi = {
  enroll: (courseId: string) => api.post(`/enrollments/${courseId}`),
  my: () => api.get('/enrollments/my'),
  progress: (courseId: string) => api.get(`/enrollments/${courseId}/progress`),
  toggleLesson: (courseId: string, lessonId: string) =>
    api.post(`/enrollments/${courseId}/lessons/${lessonId}/toggle`),
};

export const quizzesApi = {
  create: (courseId: string, data: any) => api.post(`/quizzes/course/${courseId}`, data),
  delete: (quizId: string) => api.delete(`/quizzes/${quizId}`),
  get: (quizId: string) => api.get(`/quizzes/${quizId}`),
  submit: (quizId: string, answers: Record<string, number>) =>
    api.post(`/quizzes/${quizId}/submit`, { answers }),
  attempts: (quizId: string) => api.get(`/quizzes/${quizId}/attempts`),
};

export const certificatesApi = {
  my: () => api.get('/certificates/my'),
  issue: (courseId: string) => api.post(`/certificates/issue/${courseId}`),
  verify: (code: string) => api.get(`/certificates/verify/${encodeURIComponent(code)}`),
  downloadPdf: (id: string) =>
    api.get(`/certificates/${id}/download`, { responseType: 'blob' }),
};

export const recommendationsApi = {
  personalized: (limit = 6) => api.get('/recommendations/personalized', { params: { limit } }),
  contentBased: (limit = 6) => api.get('/recommendations/content-based', { params: { limit } }),
  collaborative: (limit = 6) => api.get('/recommendations/collaborative', { params: { limit } }),
  similar: (courseId: string, limit = 4) =>
    api.get(`/recommendations/similar/${courseId}`, { params: { limit } }),
  trending: (limit = 6) => api.get('/recommendations/trending', { params: { limit } }),
};

export const careersApi = {
  list: () => api.get('/careers'),
  create: (data: any) => api.post('/careers', data),
  selectGoal: (careerPathId: string) => api.post('/careers/select', { careerPathId }),
  skillGap: (careerId?: string) =>
    api.get('/careers/skill-gap', { params: careerId ? { careerId } : undefined }),
};

export const analyticsApi = {
  student: () => api.get('/analytics/student'),
  instructor: () => api.get('/analytics/instructor'),
  admin: () => api.get('/analytics/admin'),
};
