import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { moderatorQueue } from "../data/moderator.data";

export default function ModeratorQueueScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>Moderation Queue</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {moderatorQueue.map((item) => (
          <View key={item.id} style={styles.card}>
            <View style={styles.top}>
              <Text style={styles.id}>{item.id}</Text>
              <Text style={styles.age}>{item.age}</Text>
            </View>
            <Text style={styles.type}>{item.type}</Text>
            <Text style={styles.subject}>{item.subject}</Text>
            <Text style={styles.target}>Target: {item.target}</Text>
            <View style={styles.actions}>
              <Pressable style={styles.actionBtn}><Text style={styles.actionText}>Resolve</Text></Pressable>
              <Pressable style={styles.actionBtn}><Text style={styles.actionText}>Escalate</Text></Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    height: 56,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
  },
  title: { fontSize: 17, color: "#0F172A", fontWeight: "800" },
  content: { padding: 16, gap: 10, paddingBottom: 30 },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    padding: 12,
    gap: 5,
  },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  id: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  age: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  type: { fontSize: 11, color: "#0369A1", fontWeight: "800", textTransform: "uppercase" },
  subject: { fontSize: 14, color: "#0F172A", fontWeight: "800" },
  target: { fontSize: 12, color: "#475569", fontWeight: "500" },
  actions: { marginTop: 4, flexDirection: "row", gap: 8 },
  actionBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  actionText: { color: "#0F172A", fontSize: 12, fontWeight: "700" },
});
