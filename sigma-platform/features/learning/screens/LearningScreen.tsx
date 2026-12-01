import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState, ErrorState, Skeleton } from "../../shared/components";
import type { LearningStackParamList } from "../../../navigation/types";
import { useAuth } from "../../../navigation/AuthContext";
import { learningCategories, learningDegrees, learningSpecializations } from "../data/learning.data";
import { enrollInCourse, fetchEnrolledCourses, fetchPublishedCourses } from "../services/courseService";

function categoryAccent(category: string | null | undefined): string {
  const palette = ["#0061A3", "#914800", "#059669", "#7C3AED", "#DC2626", "#EA580C"];
  const key = (category ?? "General").toUpperCase();
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = (h + key.charCodeAt(i) * (i + 1)) % palette.length;
  }
  return palette[h] ?? "#0061A3";
}

export default function LearningScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();
  const qc = useQueryClient();
  const { hasTierAccess, isAuthenticated } = useAuth();
  const [loading] = useState(false);
  const [error] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("General");

  const categories = learningCategories;
  const canAuthorLearning = hasTierAccess("gold");
  const canSeeLearningAnalytics = hasTierAccess("enterprise");
  const isGeneralTier = !hasTierAccess("gold");

  const catalogQ = useQuery({
    queryKey: ["courses", "learning-home"],
    queryFn: () => fetchPublishedCourses({ skip: 0, take: 24 }),
  });
  const featuredCourses = catalogQ.data ?? [];

  const enrolledQ = useQuery({
    queryKey: ["courses", "enrolled"],
    queryFn: () => fetchEnrolledCourses({ take: 24 }),
    enabled: isAuthenticated,
  });
  const enrolledCourses = enrolledQ.data ?? [];
  const enrolledIds = useMemo(() => new Set(enrolledCourses.map((c) => c.id)), [enrolledCourses]);
  const enrollMutation = useMutation({
    mutationFn: async (courseId: number) => enrollInCourse(courseId),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["courses", "enrolled"] }),
        qc.invalidateQueries({ queryKey: ["courses", "learning-home"] }),
      ]);
    },
  });

  const hasContent = useMemo(
    () => enrolledCourses.length > 0 || featuredCourses.length > 0,
    [enrolledCourses.length, featuredCourses.length],
  );
  const filteredFeatured = featuredCourses.filter((course) => {
    const normalizedCategory = (course.category?.trim() || "General");
    const matchesSearch = `${course.title} ${course.description ?? ""} ${course.category ?? ""}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "General" || normalizedCategory === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>Sigma Learning</Text>
          <Text style={styles.headerSub}>Courses, certificates, and degree programs</Text>
        </View>
        <Pressable onPress={() => navigation.navigate("Notifications")}>
          <Text style={styles.bell}>🔔</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.main} showsVerticalScrollIndicator={false}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search courses, skills, or instructors"
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>Find the right course and start learning</Text>
          <Text style={styles.heroCopy}>Browse structured programs by topic, level, and outcome.</Text>
          <Pressable style={styles.heroBtn} onPress={() => navigation.navigate("LearningCatalog")}>
            <Text style={styles.heroBtnText}>Browse catalog</Text>
          </Pressable>
        </View>

        {loading || catalogQ.isLoading || (isAuthenticated && enrolledQ.isLoading) ? (
          <Skeleton variant="card" count={3} />
        ) : null}
        {error || catalogQ.isError ? (
          <ErrorState message="Could not load catalog." onRetry={() => catalogQ.refetch()} />
        ) : null}
        {!loading && !error && !catalogQ.isLoading && !hasContent ? (
          <EmptyState icon="🎓" title="No courses yet" description="New learning content will appear here." />
        ) : null}
        {!loading && !error && !catalogQ.isLoading && !(isAuthenticated && enrolledQ.isLoading) && hasContent ? (
        <>
        {isGeneralTier ? (
          <View style={styles.limitPanel}>
            <Text style={styles.limitTitle}>General plan</Text>
            <Text style={styles.limitCopy}>
              You can take a limited number of courses each month. Upgrade to unlock full access.
            </Text>
            <Pressable style={styles.limitBtn} onPress={() => navigation.navigate("LearningPlans")}>
              <Text style={styles.limitBtnText}>View plans</Text>
            </Pressable>
          </View>
        ) : null}
        {canAuthorLearning ? (
          <View style={styles.authorPanel}>
            <Text style={styles.authorTitle}>Creator Studio</Text>
            <Text style={styles.authorCopy}>Build and manage course content.</Text>
            <View style={styles.authorActions}>
              <Pressable style={styles.authorBtn} onPress={() => navigation.navigate("LearningCreatorStudio")}><Text style={styles.authorBtnText}>Create Course</Text></Pressable>
              <Pressable style={styles.authorGhostBtn} onPress={() => navigation.navigate("LearningDrafts")}><Text style={styles.authorGhostBtnText}>Manage Drafts</Text></Pressable>
            </View>
          </View>
        ) : null}

        <View>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Continue Learning</Text>
            <Pressable onPress={() => navigation.navigate("LearningHistory")}>
              <Text style={styles.link}>History</Text>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
            {enrolledCourses.length === 0 ? (
              <Text style={styles.continueEmpty}>
                {isAuthenticated
                  ? "No courses in progress. Enroll from the catalog to continue learning here."
                  : "Sign in and enroll in a course to see it here."}
              </Text>
            ) : (
              enrolledCourses.map((course) => {
                const tag = (course.category?.trim() || "General").toUpperCase();
                const p = Math.min(100, Math.max(0, course.progressPercent ?? 0));
                return (
                  <Pressable
                    key={course.id}
                    style={styles.courseCard}
                    onPress={() => navigation.navigate("LearningCourseDetails", { courseId: String(course.id) })}
                  >
                    {course.thumbnailUrl ? (
                      <Image source={{ uri: course.thumbnailUrl }} style={styles.courseThumb} resizeMode="cover" />
                    ) : (
                      <View style={styles.courseThumb} />
                    )}
                    <View style={styles.courseBody}>
                      <Text style={[styles.courseTag, { color: categoryAccent(course.category) }]} numberOfLines={1}>
                        {tag}
                      </Text>
                      <Text style={styles.courseTitle} numberOfLines={2}>
                        {course.title}
                      </Text>
                      <Text style={styles.progressText}>Progress {p}%</Text>
                      <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${p}%` }]} />
                      </View>
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {categories.map((category, index) => (
            <Pressable
              key={category}
              style={[styles.chip, selectedCategory === category && styles.chipActive]}
              onPress={() => setSelectedCategory(category)}
            >
              <Text style={[styles.chipText, selectedCategory === category && styles.chipTextActive]}>{category}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* <View style={styles.featuredSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Professional Certificates</Text>
            <Pressable onPress={() => navigation.navigate("LearningCatalog")}>
              <Text style={styles.link}>All</Text>
            </Pressable>
          </View>
          {learningSpecializations.map((specialization) => (
            <Pressable key={specialization.id} style={styles.specCard} onPress={() => navigation.navigate("LearningCatalog")}>
              <Text style={styles.specTitle}>{specialization.title}</Text>
              <Text style={styles.specMeta}>{specialization.courses} courses • {specialization.duration} • {specialization.level}</Text>
            </Pressable>
          ))}
        </View> */}

        <View style={styles.featuredSection}>
          <Text style={styles.sectionTitle}>Top courses</Text>
          {filteredFeatured.map((course) => (
            <Pressable
              key={course.id}
              style={styles.featuredCard}
              onPress={() => navigation.navigate("LearningCourseDetails", { courseId: String(course.id) })}
            >
              {course.thumbnailUrl ? (
                <Image source={{ uri: course.thumbnailUrl }} style={styles.featuredImage} resizeMode="cover" />
              ) : (
                <View style={styles.featuredImage} />
              )}
              <Text style={styles.featuredTitle}>{course.title}</Text>
              <Text style={styles.featuredSubtitle} numberOfLines={2}>
                {course.description?.trim() || `${course.lessonCount} lessons`}
              </Text>
              <Text style={styles.rating}>
                {course.category ?? "General"} • {course.lessonCount} lessons • {course.isFree ? "Free" : `$${course.price}`}
              </Text>
              {isAuthenticated ? (
                <Pressable
                  style={[styles.enrollBtn, enrolledIds.has(course.id) && styles.enrollBtnDisabled]}
                  onPress={(event) => {
                    event.stopPropagation();
                    if (enrolledIds.has(course.id) || enrollMutation.isPending) return;
                    enrollMutation.mutate(course.id);
                  }}
                >
                  <Text style={styles.enrollBtnText}>
                    {enrolledIds.has(course.id)
                      ? "Enrolled"
                      : enrollMutation.isPending && enrollMutation.variables === course.id
                        ? "Enrolling..."
                        : "Enroll"}
                  </Text>
                </Pressable>
              ) : null}
            </Pressable>
          ))}
          {filteredFeatured.length === 0 ? (
            <EmptyState icon="🔎" title="No results" description="Try a different keyword." />
          ) : null}
        </View>

        <View style={styles.featuredSection}>
          <Text style={styles.sectionTitle}>Online Degrees</Text>
          {learningDegrees.map((degree) => (
            <Pressable key={degree.id} style={styles.degreeCard} onPress={() => navigation.navigate("LearningPlans")}>
              <Text style={styles.degreeTitle}>{degree.title}</Text>
              <Text style={styles.degreeMeta}>{degree.partner} • {degree.duration}</Text>
            </Pressable>
          ))}
        </View>
        {canSeeLearningAnalytics ? (
          <Pressable style={styles.analyticsPanel} onPress={() => navigation.navigate("LearningAnalytics")}>
            <Text style={styles.sectionTitle}>Education Analytics</Text>
            <Text style={styles.analyticsCopy}>Course completion, watch time, and enrollment trends dashboards appear here.</Text>
          </Pressable>
        ) : null}
        </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    height: 64,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    backgroundColor: "rgba(255,255,255,0.92)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logo: { fontSize: 22, fontWeight: "700", color: "#1A1C1C" },
  headerSub: { fontSize: 12, color: "#64748B", marginTop: 2, fontWeight: "500" },
  bell: { fontSize: 18 },
  main: { paddingTop: 14, paddingHorizontal: 16, paddingBottom: 32, gap: 22 },
  searchBar: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    gap: 8,
  },
  searchIcon: { color: "#64748B", fontSize: 16 },
  searchInput: { flex: 1, color: "#0F172A", fontSize: 14 },
  heroCard: { borderRadius: 12, backgroundColor: "#111827", padding: 14, gap: 8 },
  heroTitle: { color: "#FFFFFF", fontSize: 20, fontWeight: "700", lineHeight: 26 },
  heroCopy: { color: "#D1D5DB", fontSize: 13, lineHeight: 18 },
  heroBtn: { alignSelf: "flex-start", borderRadius: 8, backgroundColor: "#FFFFFF", paddingHorizontal: 12, paddingVertical: 8 },
  heroBtnText: { color: "#111827", fontSize: 12, fontWeight: "700" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sectionTitle: { fontSize: 20, fontWeight: "700", color: "#111827" },
  link: { color: "#2563EB", fontSize: 13, fontWeight: "600" },
  horizontalList: { gap: 12, paddingRight: 4 },
  courseCard: { width: 220, backgroundColor: "#F3F3F4", borderRadius: 10, overflow: "hidden" },
  courseThumb: { height: 120, width: "100%", backgroundColor: "#DDDDDD" },
  continueEmpty: { fontSize: 13, color: "#64748B", maxWidth: 280, lineHeight: 18 },
  courseBody: { padding: 10 },
  courseTag: { fontSize: 10, fontWeight: "700", letterSpacing: 0.3 },
  courseTitle: { marginTop: 4, fontSize: 14, fontWeight: "700", color: "#1A1C1C" },
  progressText: { marginTop: 8, fontSize: 11, color: "#666666" },
  progressBar: { marginTop: 4, height: 4, borderRadius: 10, backgroundColor: "#E5E5E5", overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#0095F6" },
  chipsRow: { gap: 10, paddingRight: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: "#F3F3F4" },
  chipActive: { backgroundColor: "#000000" },
  chipText: { fontSize: 13, color: "#1A1C1C", fontWeight: "500" },
  chipTextActive: { color: "#FFFFFF" },
  featuredSection: { gap: 12 },
  specCard: { borderRadius: 10, borderWidth: 1, borderColor: "#DBEAFE", backgroundColor: "#F8FAFC", padding: 12, gap: 4 },
  specTitle: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  specMeta: { fontSize: 12, color: "#475569" },
  limitPanel: { borderRadius: 12, padding: 14, backgroundColor: "#FFF7ED", borderWidth: 1, borderColor: "#FDBA74", gap: 8 },
  limitTitle: { fontSize: 16, fontWeight: "800", color: "#9A3412" },
  limitCopy: { fontSize: 13, color: "#9A3412" },
  limitBtn: { alignSelf: "flex-start", borderRadius: 10, backgroundColor: "#EA580C", paddingHorizontal: 12, paddingVertical: 8 },
  limitBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  authorPanel: { borderRadius: 12, padding: 14, backgroundColor: "#EFF6FF", borderWidth: 1, borderColor: "#BFDBFE", gap: 8 },
  authorTitle: { fontSize: 16, fontWeight: "800", color: "#1E3A8A" },
  authorCopy: { fontSize: 13, color: "#1E40AF" },
  authorActions: { flexDirection: "row", gap: 8, marginTop: 4 },
  authorBtn: { backgroundColor: "#2563EB", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  authorBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  authorGhostBtn: { backgroundColor: "#FFFFFF", borderRadius: 10, borderWidth: 1, borderColor: "#93C5FD", paddingHorizontal: 12, paddingVertical: 8 },
  authorGhostBtnText: { color: "#1D4ED8", fontWeight: "700", fontSize: 12 },
  analyticsPanel: { borderRadius: 12, backgroundColor: "#F8FAFC", borderWidth: 1, borderColor: "#E2E8F0", padding: 14, gap: 6 },
  analyticsCopy: { fontSize: 13, color: "#475569" },
  featuredCard: { gap: 8 },
  featuredImage: {
    height: 170,
    width: "100%",
    borderRadius: 10,
    backgroundColor: "#E5E7EB",
    overflow: "hidden",
  },
  featuredTitle: { fontSize: 16, fontWeight: "700", color: "#1A1C1C" },
  featuredSubtitle: { fontSize: 13, color: "#475569" },
  rating: {
    alignSelf: "flex-start",
    fontSize: 12,
    color: "#1A1C1C",
    backgroundColor: "#EEEEEE",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  enrollBtn: {
    alignSelf: "flex-start",
    borderRadius: 8,
    backgroundColor: "#2563EB",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  enrollBtnDisabled: {
    backgroundColor: "#94A3B8",
  },
  enrollBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  degreeCard: { borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", padding: 12, gap: 4 },
  degreeTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  degreeMeta: { fontSize: 12, color: "#64748B" },
});
