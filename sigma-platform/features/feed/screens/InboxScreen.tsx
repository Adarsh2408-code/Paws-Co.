import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMemo, useState } from "react";
import { useInboxData } from "../hooks/useInboxData";
import { EmptyState, ErrorState, Skeleton } from "../../shared/components";
import type { FeedStackParamList } from "../../../navigation/types";
import { useAuth } from "../../../navigation/AuthContext";
import type { Conversation } from "../types/feed.types";

const AVATAR = 56;

function ChatRowAvatar({ chat }: { chat: Conversation }) {
  const isGroup = chat.conversationKind === "group";
  const uri = !isGroup ? chat.peerAvatarUrl : undefined;
  const initial = (isGroup ? chat.displayName : chat.username || chat.displayName || "?").trim().charAt(0) || "•";

  if (uri) {
    return (
      <View style={styles.avatarWrap}>
        <Image source={{ uri }} style={styles.avatarImage} />
        {chat.online ? <View style={styles.onlineDot} /> : null}
      </View>
    );
  }
  if (isGroup) {
    return (
      <View style={styles.avatarWrap}>
        <View style={[styles.avatarPlaceholder, styles.avatarGroup]}>
          <Text style={styles.avatarGroupIcon}>👥</Text>
        </View>
      </View>
    );
  }
  return (
    <View style={styles.avatarWrap}>
      <View style={styles.avatarPlaceholder}>
        <Text style={styles.avatarInitial}>{initial.toUpperCase()}</Text>
      </View>
      {chat.online ? <View style={styles.onlineDot} /> : null}
    </View>
  );
}

export default function InboxScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const { query, setQuery, conversations, loading, error, refresh } = useInboxData();
  const { isEnterprise } = useAuth();
  const [segment, setSegment] = useState<"chats" | "groups">("chats");
  const [laneTab, setLaneTab] = useState<"primary" | "sales" | "support">("primary");

  const visibleConversations = useMemo(() => {
    let list =
      segment === "chats"
        ? conversations.filter((c) => c.conversationKind !== "group")
        : conversations.filter((c) => c.conversationKind === "group");

    if (isEnterprise && segment === "chats") {
      list = list.filter((chat) => (chat.inboxType ?? "primary") === laneTab);
    }
    return list;
  }, [conversations, segment, isEnterprise, laneTab]);

  /** Direct: show UserDetails userName (username field) over displayName */
  const displayName = (chat: Conversation) =>
    chat.conversationKind === "group" ? chat.displayName || chat.username : chat.username || chat.displayName;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={styles.topIcon}>←</Text>
        </Pressable>
        <Text style={styles.title}>Messages</Text>
        <Pressable onPress={() => navigation.navigate("StartConversation")} hitSlop={12}>
          <Text style={styles.composeIcon}>✎</Text>
        </Pressable>
      </View>

      <View style={styles.segmentOuter}>
        <Pressable
          style={[styles.segmentItem, segment === "chats" && styles.segmentItemActive]}
          onPress={() => setSegment("chats")}
        >
          <Text style={[styles.segmentLabel, segment === "chats" && styles.segmentLabelActive]}>Chats</Text>
        </Pressable>
        <Pressable
          style={[styles.segmentItem, segment === "groups" && styles.segmentItemActive]}
          onPress={() => setSegment("groups")}
        >
          <Text style={[styles.segmentLabel, segment === "groups" && styles.segmentLabelActive]}>Groups</Text>
        </Pressable>
      </View>

      {isEnterprise && segment === "chats" ? (
        <View style={styles.laneRow}>
          {(["primary", "sales", "support"] as const).map((tab) => (
            <Pressable
              key={tab}
              style={[styles.laneBtn, laneTab === tab && styles.laneBtnActive]}
              onPress={() => setLaneTab(tab)}
            >
              <Text style={[styles.laneText, laneTab === tab && styles.laneTextActive]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.searchBar}>
        <Text style={styles.searchGlyph}>🔍</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search"
          placeholderTextColor="#8E8E8E"
          style={styles.searchInput}
        />
      </View>

      {loading ? <Skeleton variant="list" count={6} /> : null}
      {error ? <ErrorState message={error} onRetry={() => void refresh()} /> : null}
      {!loading && !error && visibleConversations.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="💬"
            title={
              isEnterprise && segment === "chats"
                ? `No ${laneTab} ${segment} yet`
                : segment === "groups"
                  ? "No groups yet"
                  : "No conversations yet"
            }
            description={
              segment === "groups"
                ? "Create a group to chat with several people at once."
                : "Message creators and friends — your chats will show up here."
            }
            action={{ label: "New message", onPress: () => navigation.navigate("StartConversation") }}
          />
        </View>
      ) : null}
      {!loading && !error
        ? visibleConversations.map((chat) => (
            <Pressable
              key={chat.id}
              style={({ pressed }) => [styles.chatRow, pressed && styles.chatRowPressed]}
              onPress={() => {
                if (chat.conversationKind === "group" && chat.roomId) {
                  navigation.navigate("GroupChat", {
                    roomId: chat.roomId,
                    groupName: chat.displayName || chat.username,
                    memberIds: chat.memberIds ?? [],
                  });
                  return;
                }
                navigation.navigate("Chat", {
                  chatId: chat.id,
                  peerName: chat.username || chat.displayName,
                  peerAvatarUrl: chat.peerAvatarUrl,
                });
              }}
            >
              <ChatRowAvatar chat={chat} />
              <View style={styles.chatBody}>
                <View style={styles.chatTopLine}>
                  <Text style={styles.name} numberOfLines={1}>
                    {displayName(chat)}
                  </Text>
                  <Text style={styles.time}>{chat.time}</Text>
                </View>
                <Text style={styles.preview} numberOfLines={2} ellipsizeMode="tail">
                  {formatPreview(chat.lastMessage)}
                </Text>
              </View>
            </Pressable>
          ))
        : null}
    </SafeAreaView>
  );
}

function formatPreview(text: string): string {
  const t = (text || "").trim();
  if (!t) return " ";
  if (t.startsWith("[IMAGE]") || t === "📷 Image") return "Sent an image";
  return t;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  topBar: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    paddingTop: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topIcon: { fontSize: 24, color: "#000000" },
  composeIcon: { fontSize: 22, color: "#000000" },
  title: { fontSize: 17, fontWeight: "600", color: "#000000" },

  segmentOuter: {
    marginHorizontal: 16,
    marginBottom: 12,
    flexDirection: "row",
    backgroundColor: "#E5E5EA",
    borderRadius: 10,
    padding: 3,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  segmentItemActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#8E8E93",
  },
  segmentLabelActive: {
    color: "#000000",
  },

  laneRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 10,
  },
  laneBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#F2F2F7",
    alignItems: "center",
  },
  laneBtnActive: {
    backgroundColor: "#E0E0E5",
  },
  laneText: { fontSize: 12, fontWeight: "600", color: "#8E8E8E" },
  laneTextActive: { color: "#000000" },

  searchBar: {
    marginHorizontal: 16,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#F2F2F7",
  },
  searchGlyph: { fontSize: 16, opacity: 0.5 },
  searchInput: { flex: 1, fontSize: 16, color: "#000000", paddingVertical: 0 },

  chatRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  chatRowPressed: { backgroundColor: "#F2F2F7" },
  avatarWrap: {
    width: AVATAR,
    height: AVATAR,
    position: "relative",
    marginRight: 12,
  },
  avatarImage: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: "#E5E5EA",
  },
  avatarPlaceholder: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: "#D1D1D6",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarGroup: {
    backgroundColor: "#E8E0FF",
  },
  avatarGroupIcon: { fontSize: 22 },
  avatarInitial: { fontSize: 22, fontWeight: "600", color: "#3A3A3C" },
  onlineDot: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#34C759",
    borderWidth: 2.5,
    borderColor: "#FFFFFF",
  },

  chatBody: { flex: 1, minWidth: 0, paddingTop: 2 },
  chatTopLine: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 4,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
    letterSpacing: -0.2,
  },
  time: {
    fontSize: 13,
    color: "#8E8E93",
    fontWeight: "400",
  },
  preview: {
    fontSize: 15,
    lineHeight: 20,
    color: "#8E8E93",
  },

  emptyWrap: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingTop: 48,
  },
});
