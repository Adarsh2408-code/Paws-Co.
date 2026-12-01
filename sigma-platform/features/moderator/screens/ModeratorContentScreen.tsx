import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { moderationContent } from "../data/moderator.data";

export default function ModeratorContentScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>Content Review</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {moderationContent.map((item) => (
          <View key={item.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.id}>{item.id}</Text>
              <Text style={[styles.risk, item.risk === "High" ? styles.riskHigh : styles.riskMedium]}>{item.risk}</Text>
            </View>
            <Text style={styles.author}>{item.author}</Text>
            <Text style={styles.snippet}>{item.snippet}</Text>
            <Text style={styles.reason}>Reason: {item.reason}</Text>
            <View style={styles.actions}>
              <Pressable style={styles.actionBtn}><Text style={styles.actionText}>Hide</Text></Pressable>
              <Pressable style={styles.actionBtn}><Text style={styles.actionText}>Warn</Text></Pressable>
              <Pressable style={[styles.actionBtn, styles.softBtn]}><Text style={[styles.actionText, styles.softText]}>Ignore</Text></Pressable>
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
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  id: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  risk: { fontSize: 11, fontWeight: "800" },
  riskHigh: { color: "#DC2626" },
  riskMedium: { color: "#B45309" },
  author: { fontSize: 13, color: "#0F172A", fontWeight: "700" },
  snippet: { fontSize: 13, color: "#334155", fontWeight: "500" },
  reason: { fontSize: 12, color: "#64748B", fontWeight: "600" },
  actions: { marginTop: 4, flexDirection: "row", gap: 8 },
  actionBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  softBtn: { backgroundColor: "#FFFFFF" },
  actionText: { color: "#0F172A", fontSize: 12, fontWeight: "700" },
  softText: { color: "#64748B" },
});
