export type CourseListItem = {
  id: number;
  title: string;
  description?: string | null;
  thumbnailUrl?: string | null;
  category?: string | null;
  price: number;
  isFree: boolean;
  status: number;
  lessonCount: number;
  creatorUserId: string;
  viewCount: number;
};

/** Published courses the user is enrolled in (from `GET Courses/enrolled`). */
export type EnrolledCourseListItem = CourseListItem & {
  progressPercent: number;
};

export type LessonItem = {
  id: number;
  title: string;
  videoUrl?: string | null;
  sortOrder: number;
  durationSeconds?: number | null;
  isCompleted: boolean;
  lastPositionSeconds: number;
};

export type CourseDetail = {
  id: number;
  title: string;
  description?: string | null;
  thumbnailUrl?: string | null;
  previewVideoUrl?: string | null;
  category?: string | null;
  price: number;
  isFree: boolean;
  status: number;
  version: number;
  creatorUserId: string;
  viewCount: number;
  lessons: LessonItem[];
  isEnrolled: boolean;
  isCreator: boolean;
};

export type CourseAnalytics = {
  courseId: number;
  viewCount: number;
  enrollmentCount: number;
  completionRate: number;
  lessonCompletionCounts: Array<{
    lessonId: number;
    title: string;
    completedCount: number;
  }>;
};
