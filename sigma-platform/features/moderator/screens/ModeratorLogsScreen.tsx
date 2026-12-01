import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { moderatorActions } from "../data/moderator.data";

export default function ModeratorLogsScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>Moderator Logs</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {moderatorActions.map((log) => (
          <View key={log.id} style={styles.logCard}>
            <View style={styles.top}>
              <Text style={styles.id}>{log.id}</Text>
              <Text style={styles.time}>{log.time}</Text>
            </View>
            <Text style={styles.actor}>{log.actor}</Text>
            <Text style={styles.action}>{log.action}</Text>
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
  logCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  id: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  time: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  actor: { fontSize: 12, color: "#0F172A", fontWeight: "700" },
  action: { fontSize: 13, color: "#475569", fontWeight: "500" },
});
