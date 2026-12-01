import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { LearningStackParamList } from "../../../navigation/types";
import { learningHistory, learningCourses } from "../data/learning.data";

export default function LearningHistoryScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()}><Text style={styles.back}>←</Text></Pressable>
        <Text style={styles.title}>Learning History</Text>
        <View style={{ width: 20 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {learningHistory.map((item) => {
          const course = learningCourses.find((c) => c.title === item.title) ?? learningCourses[0];
          return (
            <Pressable
              key={item.id}
              style={styles.card}
              onPress={() => navigation.navigate("LearningCourseDetails", { courseId: course.id })}
            >
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.meta}>Progress {item.progress}% • {item.updatedAt}</Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${item.progress}%` }]} />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  topBar: { height: 56, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "#E2E8F0", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { fontSize: 22, fontWeight: "700", color: "#1A1C1C" },
  title: { fontSize: 16, fontWeight: "800", color: "#1A1C1C" },
  content: { padding: 14, gap: 10 },
  card: { borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", padding: 12, gap: 6 },
  cardTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  meta: { fontSize: 12, color: "#64748B", fontWeight: "600" },
  progressTrack: { height: 6, borderRadius: 999, backgroundColor: "#E2E8F0", overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#2563EB" },
});
