import { Pressable, StyleSheet, Text, View, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { LearningStackParamList } from "../../../navigation/types";
import { createCourse } from "../services/courseService";

export default function LearningCreatorStudioScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();

  const onCreate = async () => {
    try {
      const id = await createCourse({ title: "New course", category: "General" });
      navigation.navigate("LearningCourseManage", { courseId: String(id) });
    } catch {
      Alert.alert("Error", "Could not create course.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()}><Text style={styles.back}>←</Text></Pressable>
        <Text style={styles.title}>Creator Studio</Text>
        <View style={{ width: 20 }} />
      </View>
      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Course Publishing</Text>
          <Text style={styles.cardCopy}>Create and publish new courses with modules and lessons.</Text>
          <Pressable style={styles.btn} onPress={onCreate}><Text style={styles.btnText}>Create Course</Text></Pressable>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Draft Management</Text>
          <Text style={styles.cardCopy}>Review and continue incomplete course drafts.</Text>
          <Pressable style={styles.btn} onPress={() => navigation.navigate("LearningDrafts")}><Text style={styles.btnText}>Open Drafts</Text></Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  topBar: { height: 56, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "#E2E8F0", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { fontSize: 22, fontWeight: "700", color: "#1A1C1C" },
  title: { fontSize: 16, fontWeight: "800", color: "#1A1C1C" },
  content: { padding: 14, gap: 10 },
  card: { borderRadius: 12, borderWidth: 1, borderColor: "#BFDBFE", backgroundColor: "#EFF6FF", padding: 12, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: "800", color: "#1E3A8A" },
  cardCopy: { fontSize: 12, color: "#1E40AF" },
  btn: { alignSelf: "flex-start", borderRadius: 8, backgroundColor: "#2563EB", paddingHorizontal: 12, paddingVertical: 8 },
  btnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
});
