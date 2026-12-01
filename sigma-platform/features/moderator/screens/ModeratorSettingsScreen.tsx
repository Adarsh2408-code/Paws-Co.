import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../../navigation/AuthContext";

export default function ModeratorSettingsScreen() {
  const { signOut } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>Moderator Settings</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.prefCard}>
          <Text style={styles.prefTitle}>Queue notifications</Text>
          <Text style={styles.prefDesc}>Receive alerts for high priority reports.</Text>
        </View>
        <View style={styles.prefCard}>
          <Text style={styles.prefTitle}>Auto-refresh interval</Text>
          <Text style={styles.prefDesc}>Default refresh every 60 seconds.</Text>
        </View>

        <Text style={styles.sectionTitle}>Session</Text>
        <Pressable style={styles.logoutBtn} onPress={() => void signOut()}>
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    height: 56,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
    justifyContent: "center",
  },
  title: { fontSize: 17, color: "#0F172A", fontWeight: "800" },
  content: { padding: 16, gap: 10 },
  sectionTitle: { fontSize: 13, color: "#64748B", fontWeight: "700", textTransform: "uppercase" },
  prefCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  prefTitle: { fontSize: 14, color: "#0F172A", fontWeight: "800" },
  prefDesc: { fontSize: 12, color: "#64748B", fontWeight: "500" },
  logoutBtn: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  logoutText: { color: "#DC2626", fontSize: 14, fontWeight: "800" },
});
