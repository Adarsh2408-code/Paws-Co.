import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AdminStackParamList } from "../../../navigation/types";
import { auditLogs } from "../data/admin.data";

export default function AdminAuditLogsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable hitSlop={8} onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Audit Logs</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {auditLogs.map((log) => (
          <View key={log.id} style={styles.logCard}>
            <View style={styles.logTop}>
              <Text style={styles.logId}>{log.id}</Text>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, color: "#0F172A", fontWeight: "700" },
  title: { fontSize: 17, color: "#0F172A", fontWeight: "800" },
  spacer: { width: 22 },
  content: { padding: 16, gap: 10, paddingBottom: 30 },
  logCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 12,
    gap: 4,
  },
  logTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  logId: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  time: { fontSize: 11, color: "#94A3B8", fontWeight: "600" },
  actor: { fontSize: 12, color: "#0F172A", fontWeight: "700" },
  action: { fontSize: 13, color: "#475569", fontWeight: "500" },
});
