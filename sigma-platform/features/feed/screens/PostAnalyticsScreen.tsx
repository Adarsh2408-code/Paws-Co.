import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { FeedStackParamList } from "../../../navigation/types";
import { getPostById } from "../services/feedService";

export default function PostAnalyticsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const route = useRoute<RouteProp<FeedStackParamList, "PostAnalytics">>();
  const { postId } = route.params;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [likes, setLikes] = useState(0);
  const [comments, setComments] = useState(0);
  const [views, setViews] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const row = await getPostById(postId);
        if (cancelled) return;
        if (!row) {
          setError("Post not found.");
          return;
        }
        setLikes(row.likesCount ?? 0);
        setComments(row.commentCount ?? 0);
        setViews(row.viewCount ?? 0);
      } catch {
        setError("Could not load analytics.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [postId]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Post insights</Text>
        <View style={{ width: 28 }} />
      </View>
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator />
        </View>
      ) : error ? (
        <Text style={styles.err}>{error}</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.hint}>Totals from the server for this post.</Text>
          <View style={styles.card}>
            <Text style={styles.metricLabel}>Views</Text>
            <Text style={styles.metricValue}>{views.toLocaleString()}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.metricLabel}>Likes</Text>
            <Text style={styles.metricValue}>{likes.toLocaleString()}</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.metricLabel}>Comments</Text>
            <Text style={styles.metricValue}>{comments.toLocaleString()}</Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF2F6",
  },
  back: { fontSize: 22, fontWeight: "700", color: "#0F172A" },
  title: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  err: { padding: 20, color: "#B91C1C", fontWeight: "600" },
  body: { padding: 20, gap: 12 },
  hint: { fontSize: 13, color: "#64748B", marginBottom: 8 },
  card: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  metricLabel: { fontSize: 12, fontWeight: "700", color: "#64748B", textTransform: "uppercase", letterSpacing: 0.6 },
  metricValue: { marginTop: 6, fontSize: 28, fontWeight: "800", color: "#0F172A" },
});
