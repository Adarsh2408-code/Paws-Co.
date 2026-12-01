import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAuth } from "../../../navigation/AuthContext";
import type { ProfileStackParamList } from "../../../navigation/types";

export default function RoleDashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const { accountTier } = useAuth();

  const sections =
    accountTier === "enterprise"
      ? [
          "Organization members and delegation",
          "Products and commerce controls",
          "Marketing analytics dashboards",
          "Learning business pipeline",
        ]
      : accountTier === "gold"
        ? ["Monetization center", "Learning creator studio", "Audience growth insights"]
        : ["Social feed tools", "Connections management", "Profile customization"];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>
          {accountTier === "enterprise" ? "Enterprise Dashboard" : accountTier === "gold" ? "Gold Dashboard" : "General Dashboard"}
        </Text>
        <View style={{ width: 20 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {sections.map((section) => (
          <View key={section} style={styles.card}>
            <Text style={styles.cardTitle}>{section}</Text>
            <Text style={styles.cardCopy}>This module is enabled for your current user type and can be expanded with live backend data.</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  topBar: {
    height: 56,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, color: "#1A1C1C", fontWeight: "700" },
  title: { fontSize: 16, color: "#1A1C1C", fontWeight: "800" },
  content: { padding: 14, gap: 10 },
  card: { borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", padding: 12, gap: 6 },
  cardTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  cardCopy: { fontSize: 12, color: "#475569" },
});
