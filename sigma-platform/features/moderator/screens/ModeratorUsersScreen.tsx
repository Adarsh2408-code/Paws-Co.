import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
type ModeratorUserRow = { id: string; userName: string; fullName: string };

export default function ModeratorUsersScreen() {
  const users: ModeratorUserRow[] = [];
  const [query, setQuery] = useState("");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = q
      ? users.filter((u) => u.userName.toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q))
      : users;
    return source.slice(0, 50);
  }, [users, query]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>User Actions</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search users"
          placeholderTextColor="#94A3B8"
        />
        {list.map((u) => (
          <View key={u.id} style={styles.userRow}>
            <View style={styles.userMain}>
              <Text style={styles.name}>{u.fullName || u.userName}</Text>
              <Text style={styles.handle}>@{u.userName}</Text>
            </View>
            <View style={styles.actions}>
              <Pressable style={styles.btn}><Text style={styles.btnText}>Warn</Text></Pressable>
              <Pressable style={styles.btn}><Text style={styles.btnText}>Mute</Text></Pressable>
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
  search: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "500",
  },
  userRow: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  userMain: { flex: 1 },
  name: { fontSize: 14, color: "#0F172A", fontWeight: "700" },
  handle: { marginTop: 2, fontSize: 12, color: "#64748B", fontWeight: "500" },
  actions: { flexDirection: "row", gap: 6 },
  btn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  btnText: { fontSize: 11, color: "#334155", fontWeight: "700" },
});
