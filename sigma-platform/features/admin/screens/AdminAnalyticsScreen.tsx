import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AdminStackParamList } from "../../../navigation/types";
import { adminKpis } from "../data/admin.data";

export default function AdminAnalyticsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable hitSlop={8} onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Analytics</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Key Metrics</Text>
          <View style={styles.kpiGrid}>
            {adminKpis.map((k) => (
              <View key={k.id} style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>{k.label}</Text>
                <Text style={styles.kpiValue}>{k.value}</Text>
                <Text style={styles.kpiDelta}>{k.delta}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Traffic Trend (7d)</Text>
          <View style={styles.chartPlaceholder}>
            <Text style={styles.chartText}>Chart integration placeholder</Text>
          </View>
        </View>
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
  content: { padding: 16, gap: 12, paddingBottom: 30 },
  panel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 12,
    gap: 10,
  },
  panelTitle: { fontSize: 14, color: "#0F172A", fontWeight: "800" },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  kpiCard: {
    width: "48.5%",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 10,
    paddingVertical: 9,
    backgroundColor: "#F8FAFC",
  },
  kpiLabel: { fontSize: 11, color: "#64748B", fontWeight: "600" },
  kpiValue: { marginTop: 4, fontSize: 18, color: "#0F172A", fontWeight: "800" },
  kpiDelta: { marginTop: 2, fontSize: 11, color: "#2563EB", fontWeight: "700" },
  chartPlaceholder: {
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    minHeight: 170,
    alignItems: "center",
    justifyContent: "center",
  },
  chartText: { color: "#64748B", fontSize: 12, fontWeight: "600" },
});
