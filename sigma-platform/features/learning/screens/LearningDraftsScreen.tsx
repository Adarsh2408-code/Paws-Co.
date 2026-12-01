import { useQuery } from "@tanstack/react-query";
import { Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { LearningStackParamList } from "../../../navigation/types";
import { fetchMyCourses } from "../services/courseService";

/** Matches backend <see cref="Panacee.Sigma.Domain.Enums.CourseStatus" /> Draft = 0 */
const STATUS_DRAFT = 0;

export default function LearningDraftsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();

  const q = useQuery({
    queryKey: ["courses", "mine"],
    queryFn: () => fetchMyCourses(),
  });

  const drafts = (q.data ?? []).filter((c) => c.status === STATUS_DRAFT);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Course Drafts</Text>
        <View style={{ width: 20 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {q.isLoading ? (
          <ActivityIndicator style={{ marginTop: 24 }} />
        ) : q.isError ? (
          <Text style={styles.err}>Could not load drafts.</Text>
        ) : (
          drafts.map((draft) => (
            <View key={draft.id} style={styles.card}>
              <Text style={styles.cardTitle}>{draft.title}</Text>
              <Text style={styles.meta}>
                Draft • {draft.lessonCount} lessons
              </Text>
              <Pressable
                style={styles.btn}
                onPress={() => navigation.navigate("LearningCourseManage", { courseId: String(draft.id) })}
              >
                <Text style={styles.btnText}>Continue editing</Text>
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>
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
  card: { borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", padding: 12, gap: 7 },
  cardTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  meta: { fontSize: 12, color: "#64748B" },
  btn: {
    alignSelf: "flex-start",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#93C5FD",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  btnText: { color: "#1D4ED8", fontWeight: "700", fontSize: 12 },
  err: { color: "#B91C1C", marginTop: 12 },
});
