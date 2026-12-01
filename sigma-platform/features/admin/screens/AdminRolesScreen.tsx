import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AdminStackParamList } from "../../../navigation/types";
import { adminRolesSeed } from "../data/admin.data";

export default function AdminRolesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable hitSlop={8} onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Roles & Permissions</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {adminRolesSeed.map((role) => (
          <View key={role.name} style={styles.roleCard}>
            <View style={styles.roleTop}>
              <Text style={styles.roleName}>{role.name}</Text>
              <Text style={styles.roleUsers}>{role.users} users</Text>
            </View>
            <Text style={styles.permissions}>{role.permissions}</Text>
            <Pressable style={styles.editBtn}>
              <Text style={styles.editText}>Edit permissions</Text>
            </Pressable>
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
  roleCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 12,
    gap: 6,
  },
  roleTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  roleName: { fontSize: 14, color: "#0F172A", fontWeight: "800" },
  roleUsers: { fontSize: 12, color: "#64748B", fontWeight: "700" },
  permissions: { fontSize: 13, color: "#475569", fontWeight: "500" },
  editBtn: {
    marginTop: 2,
    alignSelf: "flex-start",
    borderRadius: 8,
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  editText: { color: "#4338CA", fontSize: 12, fontWeight: "700" },
});
