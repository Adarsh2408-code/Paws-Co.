import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AdminStackParamList } from "../../../navigation/types";

type AdminUserRow = { id: string; userName: string; fullName: string };

export default function AdminUsersScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();
  const users: AdminUserRow[] = [];
  const [query, setQuery] = useState("");
  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users.slice(0, 50);
    return users
      .filter((user) => user.userName.toLowerCase().includes(q) || user.fullName.toLowerCase().includes(q))
      .slice(0, 50);
  }, [users, query]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable hitSlop={8} onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Manage Users</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.searchWrap}>
          <TextInput
            placeholder="Search by name or username"
            placeholderTextColor="#94A3B8"
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
          />
          <Pressable style={styles.rolesBtn} onPress={() => navigation.navigate("AdminRoles")}>
            <Text style={styles.rolesBtnText}>Roles</Text>
          </Pressable>
        </View>
        {filteredUsers.length === 0 ? (
          <Text style={styles.empty}>No users found.</Text>
        ) : (
          filteredUsers.map((user) => (
            <View key={user.id} style={styles.userRow}>
              <View style={styles.userMain}>
                <Text style={styles.userName}>{user.fullName || user.userName}</Text>
                <Text style={styles.handle}>@{user.userName}</Text>
              </View>
              <View style={styles.userRight}>
                <Text style={styles.userId}>{user.id.slice(0, 8)}</Text>
                <Pressable style={styles.muteBtn}>
                  <Text style={styles.muteText}>Moderate</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>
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
  content: { padding: 16, gap: 10, paddingBottom: 24 },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },
  searchInput: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "500",
  },
  rolesBtn: {
    borderRadius: 10,
    backgroundColor: "#EEF2FF",
    borderWidth: 1,
    borderColor: "#C7D2FE",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rolesBtnText: { color: "#3730A3", fontSize: 12, fontWeight: "700" },
  empty: { color: "#64748B", fontSize: 14, fontWeight: "500" },
  userRow: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  userMain: { flex: 1 },
  userName: { fontSize: 14, color: "#0F172A", fontWeight: "700" },
  handle: { marginTop: 2, fontSize: 12, color: "#64748B", fontWeight: "500" },
  userRight: { alignItems: "flex-end", gap: 4 },
  userId: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  muteBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  muteText: { color: "#334155", fontSize: 11, fontWeight: "700" },
});
