import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { DiscoverStackParamList, FeedStackParamList, ProfileStackParamList } from "../../../navigation/types";
import { searchMyConnections, type ProfileListItem } from "../services/socialApi";

type Nav = NativeStackNavigationProp<DiscoverStackParamList & FeedStackParamList & ProfileStackParamList>;

type AccountFilter = "all" | "user" | "creator" | "business";

function filterToAccountType(f: AccountFilter): number | undefined {
  if (f === "user") return 1;
  if (f === "creator") return 2;
  if (f === "business") return 3;
  return undefined;
}

export default function NetworkSearchScreen() {
  const navigation = useNavigation<Nav>();
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [accountFilter, setAccountFilter] = useState<AccountFilter>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [results, setResults] = useState<ProfileListItem[]>([]);
  const [loading, setLoading] = useState(false);

  const runSearch = useCallback(async () => {
    setLoading(true);
    try {
      const q = appliedQuery.trim() || undefined;
      const items = await searchMyConnections({
        q,
        accountType: filterToAccountType(accountFilter),
        verifiedOnly: verifiedOnly || undefined,
        take: 60,
      });
      setResults(items);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [appliedQuery, accountFilter, verifiedOnly]);

  useEffect(() => {
    void runSearch();
  }, [runSearch]);

  const chip = (id: AccountFilter, label: string) => {
    const on = accountFilter === id;
    return (
      <Pressable
        key={id}
        onPress={() => setAccountFilter(id)}
        style={[styles.chip, on ? styles.chipOn : styles.chipOff]}
      >
        <Text style={[styles.chipText, on ? styles.chipTextOn : styles.chipTextOff]}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Search your network</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.searchRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Name or username"
          placeholderTextColor="#94A3B8"
          style={styles.input}
          autoCapitalize="none"
          onSubmitEditing={() => setAppliedQuery(query)}
          returnKeyType="search"
        />
        <Pressable style={styles.goBtn} onPress={() => setAppliedQuery(query)}>
          <Text style={styles.goBtnText}>Search</Text>
        </Pressable>
      </View>

      <View style={styles.filterRow}>
        {chip("all", "All")}
        {chip("user", "User")}
        {chip("creator", "Creator")}
        {chip("business", "Business")}
      </View>

      <View style={styles.verifiedRow}>
        <Text style={styles.verifiedLabel}>Verified only</Text>
        <Switch value={verifiedOnly} onValueChange={setVerifiedOnly} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#2563EB" />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.userId}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No connections match these filters.</Text>}
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() =>
                navigation.navigate("UserProfile", {
                  userId: item.userId,
                  userName: item.userName,
                  fullName: item.fullName,
                  avatarUrl: item.profileImage ?? undefined,
                })
              }
            >
              {item.profileImage ? (
                <Image source={{ uri: item.profileImage }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarPh]} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.fullName || item.userName}</Text>
                <Text style={styles.meta}>@{item.userName}</Text>
                <Text style={styles.badges}>
                  {item.isVerified ? "Verified · " : ""}
                  {item.accountType === 2 ? "Creator" : item.accountType === 3 ? "Business" : "Member"}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  top: {
    height: 52,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  back: { fontSize: 22, fontWeight: "700", color: "#1A1C1C" },
  title: { fontSize: 16, fontWeight: "800", color: "#1A1C1C" },
  searchRow: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 12, alignItems: "center" },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 12,
    fontSize: 15,
    color: "#0F172A",
  },
  goBtn: {
    backgroundColor: "#0F172A",
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 44,
    justifyContent: "center",
  },
  goBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  chipOn: { backgroundColor: "#0F172A", borderColor: "#0F172A" },
  chipOff: { backgroundColor: "#F8FAFC", borderColor: "#E2E8F0" },
  chipText: { fontSize: 12, fontWeight: "700" },
  chipTextOn: { color: "#FFFFFF" },
  chipTextOff: { color: "#475569" },
  verifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  verifiedLabel: { fontSize: 14, fontWeight: "600", color: "#334155" },
  center: { paddingTop: 40 },
  list: { paddingBottom: 40 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F4F4F5",
  },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#E5E7EB" },
  avatarPh: { backgroundColor: "#CBD5E1" },
  name: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  meta: { fontSize: 13, color: "#64748B", marginTop: 2 },
  badges: { fontSize: 11, color: "#64748B", marginTop: 4, fontWeight: "600" },
  empty: { textAlign: "center", color: "#64748B", marginTop: 32, paddingHorizontal: 24 },
});
