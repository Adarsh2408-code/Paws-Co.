import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CommonActions, useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { LearningStackParamList } from "../../../navigation/types";
import { useAuth } from "../../../navigation/AuthContext";
import ApiClient from "../../../services/ApiClient";
import {
  parseFollowRequestIdFromUrl,
  type InboxNotification,
  pullNotificationsForCurrentUser,
} from "../services/notificationsApi";
import { acceptFollowRequest } from "../../social/services/socialApi";

type NotificationItem = {
  id: string;
  type: "follow" | "like" | "comment" | "stock" | "order" | "promo" | "likesCluster" | "generic";
  actor?: string;
  text: string;
  time: string;
  actionLabel?: string;
  actionVariant?: "primary" | "secondary" | "outline";
  avatar?: string;
  preview?: string;
  senderId?: string;
  followRequestId?: number | null;
  rawUrl?: string | null;
};

function mapInboxToItems(rows: InboxNotification[]): NotificationItem[] {
  return rows.map((n, i) => {
    const followMatch = n.message.match(/^(.+?)\s+wants to follow you\.?$/i);
    const wantsFollow = followMatch != null || /wants to follow|follow you/i.test(n.message);
    const actor = followMatch ? followMatch[1].trim() : n.message.split(/ wants /i)[0]?.trim() || n.senderId.slice(0, 8);
    const text = followMatch ? "wants to follow you." : n.message;
    return {
      id: `${n.senderId}-${i}`,
      type: wantsFollow ? "follow" : "generic",
      actor,
      text,
      time: "Recent",
      actionLabel: wantsFollow ? "Accept" : undefined,
      actionVariant: wantsFollow ? "primary" : undefined,
      senderId: n.senderId,
      followRequestId: parseFollowRequestIdFromUrl(n.url),
      rawUrl: n.url ?? null,
    };
  });
}

function RightAction({ item, onPress }: { item: NotificationItem; onPress: () => void }) {
  if (item.actionLabel) {
    if (item.actionVariant === "outline") {
      return (
        <Pressable style={styles.outlineBtn} onPress={onPress}>
          <Text style={styles.outlineBtnText}>{item.actionLabel}</Text>
        </Pressable>
      );
    }
    if (item.actionVariant === "secondary") {
      return (
        <Pressable style={styles.secondaryBtn} onPress={onPress}>
          <Text style={styles.secondaryBtnText}>{item.actionLabel}</Text>
        </Pressable>
      );
    }
    return (
      <Pressable style={styles.primaryBtn} onPress={onPress}>
        <Text style={styles.primaryBtnText}>{item.actionLabel}</Text>
      </Pressable>
    );
  }

  if (item.preview) {
    return <Image source={{ uri: item.preview }} style={styles.preview} />;
  }

  if (item.type === "promo") {
    return (
      <View style={styles.percentBadge}>
        <Text style={styles.percentText}>%</Text>
      </View>
    );
  }

  return null;
}

function LeftIcon({ item }: { item: NotificationItem }) {
  if (item.type === "stock" || item.type === "order" || item.type === "promo") {
    const icon = item.type === "stock" ? "📦" : item.type === "order" ? "🚚" : "🏷️";
    return (
      <View style={[styles.iconCircle, item.type === "stock" ? styles.tertiaryTint : styles.primaryTint]}>
        <Text style={styles.iconEmoji}>{icon}</Text>
      </View>
    );
  }

  if (item.type === "likesCluster") {
    return (
      <View style={styles.clusterWrap}>
        <Image
          source={{ uri: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80&auto=format&fit=crop" }}
          style={styles.clusterTop}
        />
        <Image
          source={{ uri: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80&auto=format&fit=crop" }}
          style={styles.clusterBottom}
        />
      </View>
    );
  }

  return (
    <View style={styles.avatarWrap}>
      {item.avatar ? (
        <Image source={{ uri: item.avatar }} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, styles.avatarPlaceholder]}>
          <Text style={styles.avatarPlaceholderText}>{(item.actor ?? "?").slice(0, 1).toUpperCase()}</Text>
        </View>
      )}
      {item.type === "follow" ? (
        <View style={styles.followBadge}>
          <Text style={styles.followBadgeText}>+</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function NotificationsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();
  const { user, isAuthenticated } = useAuth();
  const userId = user?.id ? String(user.id) : "";
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInbox = useCallback(async () => {
    if (!userId) {
      setItems([]);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { notifications } = await pullNotificationsForCurrentUser(userId, 50);
      const base = mapInboxToItems(notifications);
      const enriched = await Promise.all(
        base.map(async (it) => {
          if (!it.senderId) return it;
          try {
            const res = await ApiClient.get<Record<string, unknown>>(`/UserDetails/${encodeURIComponent(it.senderId)}`);
            const d = res.data;
            if (!d || typeof d !== "object") return it;
            const un = typeof d.userName === "string" ? d.userName : undefined;
            const fn = typeof d.fullName === "string" ? d.fullName : undefined;
            const img = typeof d.profileImage === "string" ? d.profileImage : undefined;
            return {
              ...it,
              actor: un || fn || it.actor,
              avatar: img || it.avatar,
            };
          } catch {
            return it;
          }
        }),
      );
      setItems(enriched);
    } catch (e: unknown) {
      const status = (e as { response?: { status?: number } })?.response?.status;
      const msg = (e as { message?: string })?.message;
      if (status === 401) {
        setError("Sign in to load notifications.");
      } else {
        setError(
          `Could not load notifications. ${msg ?? ""} If the server cannot reach RabbitMQ, check the API logs.`,
        );
      }
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void loadInbox();
    }, [loadInbox]),
  );

  const openSenderProfile = (it: NotificationItem) => {
    if (!it.senderId) return;
    const parent = navigation.getParent();
    if (parent) {
      parent.dispatch(
        CommonActions.navigate({
          name: "Discover",
          params: {
            screen: "UserProfile",
            params: {
              userId: it.senderId,
              userName: it.actor ?? "user",
              fullName: it.actor ?? "User",
              bio: undefined,
              avatarUrl: it.avatar ?? "",
            },
          },
        }),
      );
    } else {
      Alert.alert("Open profile", `User id: ${it.senderId}`);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable onPress={() => navigation.goBack()} style={styles.iconButton}>
            <Text style={styles.backIcon}>←</Text>
          </Pressable>
          <View>
            <Text style={styles.headerTitle}>Notifications</Text>
            <Text style={styles.headerSubtitle}>
              {isAuthenticated ? "Pulled from your server queue (opens clear after load)" : "Sign in to see activity"}
            </Text>
          </View>
        </View>
        <Pressable
          style={styles.iconButton}
          onPress={() => {
            void loadInbox();
          }}
        >
          <Text style={styles.filterIcon}>↻</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0061A3" />
          <Text style={styles.mutedSmall}>Loading…</Text>
        </View>
      ) : null}

      {!loading && error ? <Text style={styles.errorText}>{error}</Text> : null}

      {!loading && !userId ? (
        <View style={styles.centered}>
          <Text style={styles.muted}>Sign in to load notifications from the API.</Text>
        </View>
      ) : null}

      {!loading && userId && !error && items.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.muted}>No new notifications. Follow requests and alerts appear here after they are sent.</Text>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!loading && userId && items.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionHeading}>Inbox</Text>
            <View style={styles.sectionCard}>
              {items.map((item, index) => (
                <Pressable
                  key={item.id}
                  style={[styles.row, index > 0 && styles.rowDivider]}
                  onPress={() => {
                    if (item.type === "follow" && item.senderId) {
                      openSenderProfile(item);
                    }
                  }}
                >
                  <View style={styles.left}>
                    <LeftIcon item={item} />
                    <View style={styles.copyBlock}>
                      <Text style={styles.rowText}>
                        {item.actor ? <Text style={styles.actor}>{item.actor} </Text> : null}
                        <Text style={styles.message}>{item.text}</Text>
                      </Text>
                      <View style={styles.metaRow}>
                        <Text style={styles.time}>{item.time}</Text>
                      </View>
                    </View>
                  </View>
                  <RightAction
                    item={item}
                    onPress={async () => {
                      if (item.type === "follow") {
                        if (item.followRequestId != null) {
                          try {
                            await acceptFollowRequest(item.followRequestId);
                            Alert.alert("Done", "Follow request accepted.");
                            setItems((prev) => prev.filter((x) => x.id !== item.id));
                          } catch {
                            Alert.alert("Error", "Could not accept this request. It may have expired or already been handled.");
                          }
                        } else {
                          openSenderProfile(item);
                        }
                        return;
                      }
                      navigation.navigate("LearningHome");
                    }}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F9F9F9" },
  header: {
    height: 68,
    paddingHorizontal: 12,
    backgroundColor: "rgba(255,255,255,0.96)",
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 4 },
  iconButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  backIcon: { fontSize: 20, color: "#0061A3", fontWeight: "700" },
  filterIcon: { fontSize: 18, color: "#3F4752" },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#1A1C1C" },
  headerSubtitle: { marginTop: 1, fontSize: 12, color: "#707884", fontWeight: "500" },
  content: { paddingBottom: 24, paddingTop: 8 },
  centered: { padding: 24, alignItems: "center", justifyContent: "center" },
  muted: { color: "#64748B", textAlign: "center", lineHeight: 20 },
  mutedSmall: { marginTop: 8, color: "#94A3B8" },
  errorText: { color: "#B91C1C", paddingHorizontal: 16, marginTop: 8, fontSize: 13 },
  section: { paddingTop: 8, paddingBottom: 6 },
  sectionHeading: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    fontSize: 11,
    letterSpacing: 1.2,
    color: "#707884",
    fontWeight: "800",
    textTransform: "uppercase",
  },
  sectionCard: {
    marginHorizontal: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(191,199,212,0.25)",
    overflow: "hidden",
  },
  row: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: "rgba(191,199,212,0.2)" },
  left: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingRight: 8 },
  copyBlock: { flex: 1, gap: 4 },
  rowText: { fontSize: 14, lineHeight: 19, color: "#3F4752" },
  actor: { color: "#1A1C1C", fontWeight: "700" },
  message: { color: "#3F4752" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  time: { fontSize: 12, color: "rgba(63,71,82,0.65)", fontWeight: "500" },
  avatarWrap: { width: 44, height: 44 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#DDDDDD" },
  avatarPlaceholder: { alignItems: "center", justifyContent: "center" },
  avatarPlaceholderText: { fontSize: 18, fontWeight: "800", color: "#64748B" },
  followBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#0061A3",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  followBadgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "900" },
  preview: { width: 44, height: 44, borderRadius: 10, backgroundColor: "#E2E2E2", borderWidth: 1, borderColor: "rgba(191,199,212,0.28)" },
  primaryBtn: { height: 32, borderRadius: 10, backgroundColor: "#0061A3", paddingHorizontal: 14, alignItems: "center", justifyContent: "center" },
  primaryBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  secondaryBtn: { height: 32, borderRadius: 10, backgroundColor: "#E4E2E1", paddingHorizontal: 14, alignItems: "center", justifyContent: "center" },
  secondaryBtnText: { color: "#656464", fontSize: 12, fontWeight: "700" },
  outlineBtn: { height: 30, borderRadius: 7, borderWidth: 1, borderColor: "#BFC7D4", paddingHorizontal: 12, alignItems: "center", justifyContent: "center" },
  outlineBtnText: { color: "#1A1C1C", fontSize: 11, fontWeight: "800" },
  iconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  primaryTint: { backgroundColor: "rgba(0,97,163,0.1)" },
  tertiaryTint: { backgroundColor: "rgba(145,72,0,0.1)" },
  iconEmoji: { fontSize: 18 },
  percentBadge: { width: 44, height: 44, borderRadius: 10, backgroundColor: "rgba(0,97,163,0.1)", alignItems: "center", justifyContent: "center" },
  percentText: { color: "#0061A3", fontSize: 16, fontWeight: "900" },
  clusterWrap: { width: 44, height: 44, position: "relative" },
  clusterTop: { position: "absolute", top: 0, left: 0, width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "#FFFFFF" },
  clusterBottom: { position: "absolute", right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "#FFFFFF" },
});
