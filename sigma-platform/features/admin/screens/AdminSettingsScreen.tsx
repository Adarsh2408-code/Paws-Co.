import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAuth } from "../../../navigation/AuthContext";
import type { AdminStackParamList } from "../../../navigation/types";

export default function AdminSettingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();
  const { signOut } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable hitSlop={8} onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Admin Settings</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.content}>
        <Text style={styles.sectionTitle}>Security</Text>
        <Pressable style={styles.navBtn} onPress={() => navigation.navigate("AdminRoles")}>
          <Text style={styles.navTitle}>Roles & permissions</Text>
          <Text style={styles.navDesc}>Manage access levels for moderators and support</Text>
        </Pressable>
        <Pressable style={styles.navBtn} onPress={() => navigation.navigate("AdminAuditLogs")}>
          <Text style={styles.navTitle}>Audit logs</Text>
          <Text style={styles.navDesc}>Review admin actions and security events</Text>
        </Pressable>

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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, color: "#0F172A", fontWeight: "700" },
  title: { fontSize: 17, color: "#0F172A", fontWeight: "800" },
  spacer: { width: 22 },
  content: { padding: 16, gap: 10 },
  sectionTitle: { fontSize: 13, color: "#64748B", fontWeight: "700", textTransform: "uppercase" },
  navBtn: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  navTitle: { fontSize: 14, color: "#0F172A", fontWeight: "800" },
  navDesc: { fontSize: 12, color: "#64748B", fontWeight: "500" },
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
