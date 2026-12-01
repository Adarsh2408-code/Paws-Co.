import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AdminStackParamList } from "../../../navigation/types";
import { moderationPosts } from "../data/admin.data";

export default function AdminPostsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable hitSlop={8} onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Posts Moderation</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {moderationPosts.map((post) => (
          <View key={post.id} style={styles.card}>
            <View style={styles.topRow}>
              <Text style={styles.id}>#{post.id}</Text>
              <Text style={[styles.badge, post.risk === "High" ? styles.badgeHigh : post.risk === "Medium" ? styles.badgeMedium : styles.badgeLow]}>
                {post.risk} Risk
              </Text>
            </View>
            <Text style={styles.author}>{post.author}</Text>
            <Text style={styles.excerpt}>{post.excerpt}</Text>
            <View style={styles.actions}>
              <Pressable style={styles.actionBtn}><Text style={styles.actionText}>Approve</Text></Pressable>
              <Pressable style={[styles.actionBtn, styles.warnBtn]}><Text style={[styles.actionText, styles.warnText]}>Remove</Text></Pressable>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, color: "#0F172A", fontWeight: "700" },
  title: { fontSize: 17, color: "#0F172A", fontWeight: "800" },
  spacer: { width: 22 },
  content: { padding: 16, gap: 10, paddingBottom: 30 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 12,
    gap: 6,
  },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  id: { fontSize: 11, color: "#94A3B8", fontWeight: "700" },
  badge: { fontSize: 11, fontWeight: "800" },
  badgeLow: { color: "#15803D" },
  badgeMedium: { color: "#B45309" },
  badgeHigh: { color: "#DC2626" },
  author: { fontSize: 13, color: "#0F172A", fontWeight: "700" },
  excerpt: { fontSize: 13, color: "#475569", fontWeight: "500" },
  actions: { flexDirection: "row", gap: 8, marginTop: 4 },
  actionBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  warnBtn: { borderColor: "#FECACA", backgroundColor: "#FEF2F2" },
  actionText: { color: "#0F172A", fontSize: 12, fontWeight: "700" },
  warnText: { color: "#DC2626" },
});
