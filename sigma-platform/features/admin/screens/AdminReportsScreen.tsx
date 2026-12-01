import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useEffect, useState } from "react";
import type { AdminStackParamList } from "../../../navigation/types";
import { fetchReports, type ReportDto } from "../services/adminReportsApi";

const TARGET_POST = 2;

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
  } catch {
    return iso;
  }
}

export default function AdminReportsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();
  const [filterPostsOnly, setFilterPostsOnly] = useState(true);
  const [rows, setRows] = useState<ReportDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchReports({
        targetType: filterPostsOnly ? TARGET_POST : undefined,
        take: 100,
      });
      setRows(data);
    } catch {
      setError("Could not load reports.");
      setRows([]);
    }
  }, [filterPostsOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable hitSlop={8} onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Reports Queue</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.filterRow}>
        <Pressable
          onPress={() => setFilterPostsOnly(true)}
          style={[styles.filterChip, filterPostsOnly && styles.filterChipOn]}
        >
          <Text style={[styles.filterText, filterPostsOnly && styles.filterTextOn]}>Posts</Text>
        </Pressable>
        <Pressable
          onPress={() => setFilterPostsOnly(false)}
          style={[styles.filterChip, !filterPostsOnly && styles.filterChipOn]}
        >
          <Text style={[styles.filterText, !filterPostsOnly && styles.filterTextOn]}>All</Text>
        </Pressable>
        <Pressable onPress={() => void load()} style={styles.refreshBtn}>
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>

      {error ? <Text style={styles.errBanner}>{error}</Text> : null}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {rows.length === 0 && !error ? <Text style={styles.empty}>No reports.</Text> : null}
        {rows.map((report) => (
          <View key={report.id} style={styles.card}>
            <View style={styles.rowTop}>
              <Text style={styles.reportId}>#{report.id}</Text>
              <Text style={styles.time}>{formatTime(report.created)}</Text>
            </View>
            <Text style={styles.reason}>{report.reason}</Text>
            <Text style={styles.target}>
              Target type {report.targetType} · id {report.targetId}
            </Text>
            <View style={styles.footer}>
              <Text style={styles.status}>Status {report.status}</Text>
              <Text style={styles.severity}>Severity {report.severity}</Text>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, color: "#0F172A", fontWeight: "700" },
  title: { fontSize: 17, color: "#0F172A", fontWeight: "800" },
  spacer: { width: 22 },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#F1F5F9",
  },
  filterChipOn: { backgroundColor: "#DBEAFE" },
  filterText: { fontSize: 13, fontWeight: "700", color: "#64748B" },
  filterTextOn: { color: "#1D4ED8" },
  refreshBtn: { marginLeft: "auto" },
  refreshText: { fontSize: 13, fontWeight: "700", color: "#2563EB" },
  errBanner: { paddingHorizontal: 16, color: "#B91C1C", fontSize: 13, marginBottom: 6 },
  empty: { textAlign: "center", color: "#94A3B8", padding: 24 },
  content: { padding: 16, gap: 10, paddingBottom: 30 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 12,
    gap: 5,
  },
  rowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  reportId: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  time: { fontSize: 11, color: "#94A3B8", fontWeight: "600" },
  reason: { fontSize: 14, color: "#0F172A", fontWeight: "800" },
  target: { fontSize: 12, color: "#475569", fontWeight: "600" },
  footer: { marginTop: 3, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  status: { fontSize: 12, color: "#0369A1", fontWeight: "700" },
  severity: { fontSize: 11, fontWeight: "800" },
  sevCritical: { color: "#DC2626" },
  sevOther: { color: "#B45309" },
});
