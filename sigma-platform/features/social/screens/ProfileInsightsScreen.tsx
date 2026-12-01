import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { ProfileStackParamList } from "../../../navigation/types";
import { getMyProfileInsights, type ProfileInsights } from "../services/socialApi";
import { ScreenLoader } from "../../shared/components";

export default function ProfileInsightsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const [data, setData] = useState<ProfileInsights | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await getMyProfileInsights());
    } catch {
      setData(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!data) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.top}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
            <Text style={styles.back}>←</Text>
          </Pressable>
          <Text style={styles.title}>Insights</Text>
          <View style={{ width: 28 }} />
        </View>
        <ScreenLoader label="Loading insights…" />
      </SafeAreaView>
    );
  }

  const stat = (label: string, value: string | number) => (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Insights</Text>
        <View style={{ width: 28 }} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.head}>Profile views</Text>
        <View style={styles.row2}>
          {stat("Last 7 days", data.viewsLast7Days)}
          {stat("Last 30 days", data.viewsLast30Days)}
        </View>
        {stat("Unique viewers (7d)", data.uniqueViewersLast7Days)}
        <Text style={[styles.head, { marginTop: 24 }]}>Connections & reach</Text>
        <View style={styles.row2}>
          {stat("Connections", data.connectionCount)}
          {stat("New (30d)", data.newConnectionsLast30Days)}
        </View>
        <View style={styles.row2}>
          {stat("Pending invites", data.pendingIncomingCount)}
          {stat("Followers", data.followerCount)}
        </View>
        {stat("Following", data.followingCount)}
      </ScrollView>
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
  body: { padding: 16, paddingBottom: 48 },
  head: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginBottom: 10 },
  row2: { flexDirection: "row", gap: 10, marginBottom: 10 },
  statCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    backgroundColor: "#F8FAFC",
  },
  statValue: { fontSize: 22, fontWeight: "800", color: "#0F172A" },
  statLabel: { fontSize: 12, color: "#64748B", marginTop: 4, fontWeight: "600" },
});
