import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator, Share, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CommonActions, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import type { LearningStackParamList } from "../../../navigation/types";
import { enrollInCourse, fetchCourseById, recordCourseView } from "../services/courseService";
import { PUBLIC_POST_URL_BASE } from "../../../utils/CONSTANTS";
import { openReportCourseFlow } from "../../feed/services/postReports";
import CommentsSheet from "../../feed/components/CommentsSheet";
import { useCommentsSheet } from "../../feed/hooks/useCommentsSheet";

function parseId(s: string): number {
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export default function LearningCourseDetailsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();
  const route = useRoute<RouteProp<LearningStackParamList, "LearningCourseDetails">>();
  const courseId = parseId(route.params.courseId);
  const qc = useQueryClient();
  const [commentsVisible, setCommentsVisible] = useState(false);
  const commentsPostId: string | null = null;
  const {
    comments,
    loading: commentsLoading,
    error: commentsError,
    refresh: refreshComments,
    submitComment,
    toggleCommentLike,
  } = useCommentsSheet(commentsPostId);

  const q = useQuery({
    queryKey: ["course", courseId],
    queryFn: () => fetchCourseById(courseId),
    enabled: courseId > 0,
  });

  useEffect(() => {
    if (courseId <= 0) return;
    void recordCourseView(courseId).catch(() => {});
  }, [courseId]);

  const enroll = useMutation({
    mutationFn: () => enrollInCourse(courseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["course", courseId] });
      qc.invalidateQueries({ queryKey: ["courses", "enrolled"] });
    },
  });

  const course = q.data;
  const commentPreview = useMemo(() => comments.slice(0, 3), [comments]);
  const firstLessonId = course?.lessons?.length
    ? [...course.lessons].sort((a, b) => a.sortOrder - b.sortOrder)[0]?.id
    : undefined;

  const onShare = async () => {
    if (!course) return;
    const msg = `${course.title}\n${PUBLIC_POST_URL_BASE.replace("/p/", "/c/")}${course.id}`;
    try {
      await Share.share({ message: msg, title: course.title });
    } catch {
      /* ignore */
    }
  };

  if (courseId <= 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.err}>Invalid course.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Course Details</Text>
        <View style={{ width: 20 }} />
      </View>
      {q.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : q.isError || !course ? (
        <View style={styles.center}>
          <Text style={styles.err}>Could not load this course.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.hero}>
            <Text style={styles.heroTitle}>{course.title}</Text>
            {course.description ? <Text style={styles.heroSubtitle}>{course.description}</Text> : null}
            <Text style={styles.meta}>
              {course.category ?? "General"} • {course.lessons.length} lessons • Views {course.viewCount}
            </Text>
            <Text style={styles.metaSub}>{course.isFree ? "Free" : `$${course.price}`}</Text>
            {!course.isCreator ? (
              <Pressable
                style={[styles.primaryBtn, course.isEnrolled && styles.primaryBtnDisabled]}
                onPress={() => enroll.mutate()}
                disabled={enroll.isPending || course.isEnrolled}
              >
                <Text style={styles.primaryBtnText}>
                  {course.isEnrolled ? "Enrolled" : enroll.isPending ? "Enrolling…" : "Enroll to watch"}
                </Text>
              </Pressable>
            ) : null}
            {firstLessonId != null && (course.isCreator || course.isEnrolled) ? (
              <Pressable
                style={styles.primaryBtn}
                onPress={() =>
                  navigation.navigate("LearningLessonPlayer", {
                    courseId: String(course.id),
                    lessonId: String(firstLessonId),
                  })
                }
              >
                <Text style={styles.primaryBtnText}>Start course</Text>
              </Pressable>
            ) : null}
            <Pressable style={styles.secondaryBtn} onPress={onShare}>
              <Text style={styles.secondaryBtnText}>Share</Text>
            </Pressable>
            {course.isCreator ? (
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => navigation.navigate("LearningCourseManage", { courseId: String(course.id) })}
              >
                <Text style={styles.secondaryBtnText}>Edit course</Text>
              </Pressable>
            ) : (
              <>
                <Pressable
                  style={styles.secondaryBtn}
                  onPress={() => {
                    navigation.dispatch(
                      CommonActions.navigate({
                        name: "Home",
                        params: { screen: "Chat", params: { chatId: course.creatorUserId } },
                      }),
                    );
                  }}
                >
                  <Text style={styles.secondaryBtnText}>Message creator</Text>
                </Pressable>
                <Pressable
                  style={styles.secondaryBtn}
                  onPress={() => openReportCourseFlow(String(course.id))}
                >
                  <Text style={styles.secondaryBtnText}>Report course</Text>
                </Pressable>
              </>
            )}
          </View>

          <View style={styles.reviewsPlaceholder}>
            <View style={styles.commentsHeader}>
              <Text style={styles.reviewsTitle}>Comments ({comments.length})</Text>
              <Pressable onPress={() => setCommentsVisible(true)}>
                <Text style={styles.openCommentsLink}>View all</Text>
              </Pressable>
            </View>
            {commentsLoading ? <Text style={styles.reviewsCopy}>Loading comments...</Text> : null}
            {!commentsLoading && commentsError ? <Text style={styles.reviewsCopy}>{commentsError}</Text> : null}
            {!commentsLoading && !commentsError && comments.length === 0 ? (
              <Text style={styles.reviewsCopy}>No comments yet. Start the discussion.</Text>
            ) : null}
            {!commentsLoading && !commentsError
              ? commentPreview.map((comment) => (
                  <View key={comment.id} style={styles.commentRow}>
                    <Text style={styles.commentUser}>{comment.user}</Text>
                    <Text style={styles.commentBody}>{comment.text}</Text>
                    <Text style={styles.commentMeta}>
                      {comment.time} • {comment.likesCount ?? Number(comment.likes || 0)} likes
                    </Text>
                  </View>
                ))
              : null}
            <Pressable style={styles.secondaryBtn} onPress={() => setCommentsVisible(true)}>
              <Text style={styles.secondaryBtnText}>Add comment</Text>
            </Pressable>
          </View>

          <View style={styles.lessonList}>
            <Text style={styles.listTitle}>Course content</Text>
            {[...course.lessons]
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((lesson) => (
                <Pressable
                  key={lesson.id}
                  style={styles.lessonRow}
                  onPress={() => {
                    if (!course.isCreator && !course.isEnrolled) return;
                    navigation.navigate("LearningLessonPlayer", {
                      courseId: String(course.id),
                      lessonId: String(lesson.id),
                    });
                  }}
                >
                  <Text style={styles.lessonTitle}>
                    {lesson.title}
                    {lesson.isCompleted ? " ✓" : ""}
                  </Text>
                  <Text style={styles.lessonMeta}>
                    {!course.isCreator && !course.isEnrolled ? "Enroll to watch" : "›"}
                  </Text>
                </Pressable>
              ))}
          </View>
        </ScrollView>
      )}
      <CommentsSheet
        visible={commentsVisible}
        onClose={() => setCommentsVisible(false)}
        draftPostId={commentsPostId}
        comments={comments}
        loading={commentsLoading}
        error={commentsError}
        onRetry={() => void refreshComments()}
        onAddComment={(text) => {
          void (async () => {
            try {
              await submitComment(text);
            } catch {
              Alert.alert("Error", "Could not post comment. Try again.");
            }
          })();
        }}
        onToggleCommentLike={(id) => void toggleCommentLike(id)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  err: { color: "#B91C1C", fontSize: 14 },
  topBar: {
    height: 56,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, fontWeight: "700", color: "#1A1C1C" },
  title: { fontSize: 16, fontWeight: "800", color: "#1A1C1C" },
  content: { padding: 14, gap: 12 },
  hero: { borderRadius: 12, backgroundColor: "#EFF6FF", borderWidth: 1, borderColor: "#BFDBFE", padding: 12, gap: 7 },
  heroTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  heroSubtitle: { fontSize: 13, color: "#334155" },
  meta: { fontSize: 12, color: "#1D4ED8", fontWeight: "700" },
  metaSub: { fontSize: 12, color: "#334155" },
  primaryBtn: { marginTop: 4, alignSelf: "flex-start", backgroundColor: "#2563EB", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  secondaryBtn: {
    alignSelf: "flex-start",
    marginTop: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#93C5FD",
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#FFFFFF",
  },
  secondaryBtnText: { color: "#1D4ED8", fontWeight: "700", fontSize: 12 },
  reviewsPlaceholder: { borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", padding: 12, gap: 4 },
  commentsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  openCommentsLink: { color: "#2563EB", fontSize: 12, fontWeight: "700" },
  reviewsTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  reviewsCopy: { fontSize: 12, color: "#64748B" },
  commentRow: { marginTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#E2E8F0", paddingTop: 6, gap: 2 },
  commentUser: { fontSize: 12, color: "#0F172A", fontWeight: "700" },
  commentBody: { fontSize: 12, color: "#334155" },
  commentMeta: { fontSize: 11, color: "#64748B", fontWeight: "600" },
  lessonList: { gap: 8 },
  listTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginBottom: 2 },
  lessonRow: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    padding: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  lessonTitle: { flex: 1, fontSize: 13, fontWeight: "700", color: "#0F172A", paddingRight: 8 },
  lessonMeta: { fontSize: 12, color: "#64748B", fontWeight: "700" },
});
