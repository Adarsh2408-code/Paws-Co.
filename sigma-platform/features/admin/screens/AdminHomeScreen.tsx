import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AdminStackParamList } from "../../../navigation/types";
import { useAuth } from "../../../navigation/AuthContext";
import { adminKpis, adminReports } from "../data/admin.data";

export default function AdminHomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();
  const { user } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>Admin Panel</Text>
        <Text style={styles.subtitle}>Welcome {user?.fullName || user?.userName || "Admin"}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Overview</Text>
        <View style={styles.statsGrid}>
          {adminKpis.map((kpi) => (
            <MetricCard key={kpi.id} label={kpi.label} value={kpi.value} delta={kpi.delta} />
          ))}
        </View>

        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickGrid}>
          <QuickAction title="Users" desc="Manage users" onPress={() => navigation.navigate("AdminUsers")} />
          <QuickAction title="Posts" desc="Moderate posts" onPress={() => navigation.navigate("AdminPosts")} />
          <QuickAction title="Reports" desc="Review reports" onPress={() => navigation.navigate("AdminReports")} />
          <QuickAction title="Analytics" desc="Usage metrics" onPress={() => navigation.navigate("AdminAnalytics")} />
          <QuickAction title="Roles" desc="Permissions" onPress={() => navigation.navigate("AdminRoles")} />
          <QuickAction title="Audit Logs" desc="Track admin actions" onPress={() => navigation.navigate("AdminAuditLogs")} />
        </View>

        <Text style={styles.sectionTitle}>Latest Reports</Text>
        <View style={styles.listCard}>
          {adminReports.slice(0, 3).map((report) => (
            <View key={report.id} style={styles.reportRow}>
              <View style={styles.reportMain}>
                <Text style={styles.reportId}>{report.id}</Text>
                <Text style={styles.reportReason}>{report.reason}</Text>
              </View>
              <Text style={styles.reportSeverity}>{report.severity}</Text>
            </View>
          ))}
          <Pressable style={styles.viewAllBtn} onPress={() => navigation.navigate("AdminReports")}>
            <Text style={styles.viewAllText}>View all reports</Text>
          </Pressable>
        </View>

        <Pressable style={styles.actionCard} onPress={() => navigation.navigate("AdminSettings")}>
          <Text style={styles.actionTitle}>Admin settings</Text>
          <Text style={styles.actionDesc}>Security, logout, and account tools</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function MetricCard({ label, value, delta }: { label: string; value: string; delta: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricDelta}>{delta}</Text>
    </View>
  );
}

function QuickAction({ title, desc, onPress }: { title: string; desc: string; onPress: () => void }) {
  return (
    <Pressable style={styles.quickItem} onPress={onPress}>
      <Text style={styles.quickTitle}>{title}</Text>
      <Text style={styles.quickDesc}>{desc}</Text>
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
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  sectionTitle: { fontSize: 13, color: "#64748B", fontWeight: "700", textTransform: "uppercase" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metric: {
    width: "48.5%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  metricValue: { fontSize: 22, fontWeight: "800", color: "#0F172A" },
  metricLabel: { marginTop: 4, fontSize: 12, color: "#64748B", fontWeight: "600" },
  metricDelta: { marginTop: 8, fontSize: 11, color: "#2563EB", fontWeight: "700" },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickItem: {
    width: "48.5%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  quickTitle: { fontSize: 14, color: "#0F172A", fontWeight: "800" },
  quickDesc: { marginTop: 2, fontSize: 12, color: "#64748B", fontWeight: "500" },
  listCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  reportRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  reportMain: { gap: 2 },
  reportId: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  reportReason: { fontSize: 13, color: "#0F172A", fontWeight: "700" },
  reportSeverity: { fontSize: 11, color: "#DC2626", fontWeight: "800" },
  viewAllBtn: {
    marginTop: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#EEF2FF",
  },
  viewAllText: { color: "#3730A3", fontSize: 12, fontWeight: "700" },
  actionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  actionTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  actionDesc: { marginTop: 4, fontSize: 13, color: "#64748B", fontWeight: "500" },
});
