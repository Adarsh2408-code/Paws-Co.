import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { useAuth } from "../../../navigation/AuthContext";
import type { ModeratorStackParamList } from "../../../navigation/types";
import { moderatorKpis, moderatorQueue } from "../data/moderator.data";

export default function ModeratorHomeScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<ModeratorStackParamList>>();
  const { user } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>Moderator Console</Text>
        <Text style={styles.subtitle}>Signed in as {user?.fullName || user?.userName || "Moderator"}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Today</Text>
        <View style={styles.kpiGrid}>
          {moderatorKpis.map((k) => (
            <View key={k.id} style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>{k.label}</Text>
              <Text style={styles.kpiValue}>{k.value}</Text>
              <Text style={styles.kpiDelta}>{k.delta}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Tools</Text>
        <View style={styles.toolsGrid}>
          <ToolCard title="Queue" desc="Pending moderation tasks" onPress={() => navigation.navigate("ModeratorQueue")} />
          <ToolCard title="Content" desc="Post/comment review" onPress={() => navigation.navigate("ModeratorContent")} />
          <ToolCard title="Users" desc="User action controls" onPress={() => navigation.navigate("ModeratorUsers")} />
          <ToolCard title="Logs" desc="Moderator action history" onPress={() => navigation.navigate("ModeratorLogs")} />
        </View>

        <Text style={styles.sectionTitle}>Priority Queue</Text>
        <View style={styles.listCard}>
          {moderatorQueue.map((item) => (
            <View key={item.id} style={styles.queueRow}>
              <View style={styles.queueMain}>
                <Text style={styles.queueId}>{item.id}</Text>
                <Text style={styles.queueSubject}>{item.subject}</Text>
              </View>
              <Text style={[styles.priority, item.priority === "Critical" ? styles.priorityCritical : styles.priorityOther]}>
                {item.priority}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ToolCard({ title, desc, onPress }: { title: string; desc: string; onPress: () => void }) {
  return (
    <Pressable style={styles.toolCard} onPress={onPress}>
      <Text style={styles.toolTitle}>{title}</Text>
      <Text style={styles.toolDesc}>{desc}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  title: { fontSize: 24, fontWeight: "800", color: "#0F172A" },
  subtitle: { marginTop: 4, fontSize: 13, color: "#64748B", fontWeight: "500" },
  content: { padding: 16, gap: 12, paddingBottom: 28 },
  sectionTitle: { fontSize: 13, color: "#64748B", fontWeight: "700", textTransform: "uppercase" },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  kpiCard: {
    width: "48.5%",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  kpiLabel: { fontSize: 11, color: "#64748B", fontWeight: "600" },
  kpiValue: { marginTop: 4, fontSize: 20, color: "#0F172A", fontWeight: "800" },
  kpiDelta: { marginTop: 3, fontSize: 11, color: "#2563EB", fontWeight: "700" },
  toolsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  toolCard: {
    width: "48.5%",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  toolTitle: { fontSize: 14, color: "#0F172A", fontWeight: "800" },
  toolDesc: { marginTop: 2, fontSize: 12, color: "#64748B", fontWeight: "500" },
  listCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  queueRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 4 },
  queueMain: { flex: 1, paddingRight: 8 },
  queueId: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  queueSubject: { marginTop: 2, fontSize: 13, color: "#0F172A", fontWeight: "700" },
  priority: { fontSize: 11, fontWeight: "800" },
  priorityCritical: { color: "#DC2626" },
  priorityOther: { color: "#B45309" },
});
