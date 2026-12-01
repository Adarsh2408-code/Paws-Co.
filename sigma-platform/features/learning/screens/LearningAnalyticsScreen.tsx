import { useQuery } from "@tanstack/react-query";
import { Pressable, StyleSheet, Text, View, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import type { LearningStackParamList } from "../../../navigation/types";
import { fetchCourseAnalytics, fetchMyCourses } from "../services/courseService";

function parseId(s: string | undefined): number {
  if (!s) return 0;
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export default function LearningAnalyticsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();
  const route = useRoute<RouteProp<LearningStackParamList, "LearningAnalytics">>();
  const paramId = parseId(route.params?.courseId);

  const mineQ = useQuery({
    queryKey: ["courses", "mine"],
    queryFn: () => fetchMyCourses({ take: 20 }),
    enabled: paramId <= 0,
  });

  const resolvedCourseId =
    paramId > 0 ? paramId : (mineQ.data?.find((c) => c.status === 1)?.id ?? mineQ.data?.[0]?.id ?? 0);

  const analyticsQ = useQuery({
    queryKey: ["course", resolvedCourseId, "analytics"],
    queryFn: () => fetchCourseAnalytics(resolvedCourseId),
    enabled: resolvedCourseId > 0,
  });

  const a = analyticsQ.data;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Learning Analytics</Text>
        <View style={{ width: 20 }} />
      </View>
      <View style={styles.content}>
        {analyticsQ.isLoading || mineQ.isLoading ? (
          <ActivityIndicator style={{ marginTop: 24 }} />
        ) : resolvedCourseId <= 0 ? (
          <Text style={styles.meta}>Create and publish a course to see analytics.</Text>
        ) : analyticsQ.isError ? (
          <Text style={styles.err}>Could not load analytics (creator only).</Text>
        ) : (
          <>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Views</Text>
              <Text style={styles.metricValue}>{a?.viewCount ?? 0}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Enrollments</Text>
              <Text style={styles.metricValue}>{a?.enrollmentCount ?? 0}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Completion rate</Text>
              <Text style={styles.metricValue}>
                {a ? `${Math.round(a.completionRate * 100)}%` : "—"}
              </Text>
            </View>
            {a?.lessonCompletionCounts?.length ? (
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>Lesson completions</Text>
                {a.lessonCompletionCounts.map((l) => (
                  <Text key={l.lessonId} style={styles.lessonLine}>
                    {l.title}: {l.completedCount}
                  </Text>
                ))}
              </View>
            ) : null}
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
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
  content: { padding: 14, gap: 10 },
  metricCard: { borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", padding: 12, gap: 4 },
  metricLabel: { fontSize: 12, color: "#64748B", fontWeight: "700" },
  metricValue: { fontSize: 20, color: "#0F172A", fontWeight: "800" },
  lessonLine: { fontSize: 12, color: "#334155" },
  meta: { fontSize: 13, color: "#64748B" },
  err: { color: "#B91C1C", fontSize: 13 },
});
