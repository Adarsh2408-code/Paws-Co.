import { useQuery } from "@tanstack/react-query";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import type { LearningStackParamList } from "../../../navigation/types";
import { learningCategories } from "../data/learning.data";
import { useState } from "react";
import { fetchPublishedCourses } from "../services/courseService";

export default function LearningCatalogScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();
  const route = useRoute<RouteProp<LearningStackParamList, "LearningCatalog">>();
  const category = route.params?.category;
  const [search, setSearch] = useState("");

  const q = useQuery({
    queryKey: ["courses", "catalog"],
    queryFn: () => fetchPublishedCourses({ skip: 0, take: 100 }),
  });

  const list = (q.data ?? []).filter((c) => {
    if (category && c.category !== category) return false;
    const qry = search.toLowerCase().trim();
    if (!qry) return true;
    return `${c.title} ${c.description ?? ""}`.toLowerCase().includes(qry);
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>{category ? `${category} Courses` : "Course Catalog"}</Text>
        <View style={{ width: 20 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.hint}>Categories: {learningCategories.slice(0, 5).join(", ")}…</Text>
        <View style={styles.searchWrap}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Filter by title or description"
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
        </View>
        {q.isLoading ? (
          <ActivityIndicator style={{ marginTop: 24 }} />
        ) : q.isError ? (
          <Text style={styles.err}>Could not load courses. Pull to retry later.</Text>
        ) : (
          list.map((course) => (
            <Pressable
              key={course.id}
              style={styles.card}
              onPress={() => navigation.navigate("LearningCourseDetails", { courseId: String(course.id) })}
            >
              <Text style={styles.cardTitle}>{course.title}</Text>
              {course.description ? <Text style={styles.cardSubtitle} numberOfLines={2}>{course.description}</Text> : null}
              <Text style={styles.meta}>
                {course.category ?? "General"} • {course.lessonCount} lessons • {course.isFree ? "Free" : `$${course.price}`}
              </Text>
            </Pressable>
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
  hint: { fontSize: 11, color: "#94A3B8" },
  searchWrap: { marginBottom: 2 },
  searchInput: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    color: "#0F172A",
    fontSize: 14,
  },
  card: { borderWidth: 1, borderColor: "#E2E8F0", borderRadius: 12, padding: 12, backgroundColor: "#F8FAFC", gap: 6 },
  cardTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  cardSubtitle: { fontSize: 13, color: "#475569" },
  meta: { fontSize: 12, color: "#64748B", fontWeight: "600" },
  err: { color: "#B91C1C", marginTop: 12 },
});
