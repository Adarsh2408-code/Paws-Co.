import ApiClient from "../../../services/ApiClient";
import type { CourseAnalytics, CourseDetail, CourseListItem, EnrolledCourseListItem } from "../types/course.types";

const BASE = "Courses";

export async function fetchPublishedCourses(params: {
  skip?: number;
  take?: number;
  creatorUserId?: string;
}): Promise<CourseListItem[]> {
  const { data } = await ApiClient.get<CourseListItem[]>(BASE, {
    params: {
      skip: params.skip ?? 0,
      take: params.take ?? 20,
      creatorUserId: params.creatorUserId,
    },
  });
  return data ?? [];
}

export async function fetchMyCourses(params?: { skip?: number; take?: number }): Promise<CourseListItem[]> {
  const { data } = await ApiClient.get<CourseListItem[]>(`${BASE}/mine`, {
    params: { skip: params?.skip ?? 0, take: params?.take ?? 50 },
  });
  return data ?? [];
}

/** Published courses the current user is enrolled in, with progress (0–100). */
export async function fetchEnrolledCourses(params?: { skip?: number; take?: number }): Promise<EnrolledCourseListItem[]> {
  const { data } = await ApiClient.get<EnrolledCourseListItem[]>(`${BASE}/enrolled`, {
    params: { skip: params?.skip ?? 0, take: params?.take ?? 24 },
  });
  return data ?? [];
}

export async function fetchCourseById(courseId: number): Promise<CourseDetail> {
  const { data } = await ApiClient.get<CourseDetail>(`${BASE}/${courseId}`);
  return data;
}

export async function createCourse(body: { title: string; description?: string; category?: string }): Promise<number> {
  const normalizedCategory = body.category?.trim() || "General";
  const { data } = await ApiClient.post<number>(BASE, {
    ...body,
    category: normalizedCategory,
  });
  return data;
}

export async function updateCourse(
  courseId: number,
  body: Partial<{
    title: string;
    description: string | null;
    thumbnailUrl: string | null;
    previewVideoUrl: string | null;
    category: string | null;
    price: number;
    isFree: boolean;
  }>,
): Promise<void> {
  await ApiClient.patch(`${BASE}/${courseId}`, body);
}

export async function deleteCourse(courseId: number): Promise<void> {
  await ApiClient.delete(`${BASE}/${courseId}`);
}

export async function publishCourse(courseId: number): Promise<void> {
  await ApiClient.post(`${BASE}/${courseId}/publish`);
}

export async function setCourseDraft(courseId: number): Promise<void> {
  await ApiClient.post(`${BASE}/${courseId}/draft`);
}

export async function recordCourseView(courseId: number): Promise<void> {
  await ApiClient.post(`${BASE}/${courseId}/view`);
}

export async function createLesson(
  courseId: number,
  body: { title: string; videoUrl?: string; durationSeconds?: number },
): Promise<number> {
  const { data } = await ApiClient.post<number>(`${BASE}/${courseId}/lessons`, body);
  return data;
}

export async function updateLesson(
  lessonId: number,
  body: Partial<{ title: string; videoUrl: string | null; durationSeconds: number | null }>,
): Promise<void> {
  await ApiClient.patch(`${BASE}/lessons/${lessonId}`, body);
}

export async function deleteLesson(lessonId: number): Promise<void> {
  await ApiClient.delete(`${BASE}/lessons/${lessonId}`);
}

export async function reorderLessons(
  courseId: number,
  order: Array<{ lessonId: number; sortOrder: number }>,
): Promise<void> {
  await ApiClient.put(`${BASE}/${courseId}/lessons/reorder`, { order });
}

export async function enrollInCourse(courseId: number): Promise<void> {
  await ApiClient.post(`${BASE}/${courseId}/enroll`);
}

export async function markLessonComplete(courseId: number, lessonId: number): Promise<void> {
  await ApiClient.post(`${BASE}/${courseId}/lessons/${lessonId}/complete`);
}

export async function updateLessonProgress(
  courseId: number,
  lessonId: number,
  lastPositionSeconds: number,
): Promise<void> {
  await ApiClient.patch(`${BASE}/${courseId}/lessons/${lessonId}/progress`, { lastPositionSeconds });
}

export async function fetchCourseAnalytics(courseId: number): Promise<CourseAnalytics> {
  const { data } = await ApiClient.get<CourseAnalytics>(`${BASE}/${courseId}/analytics`);
  return data;
}
