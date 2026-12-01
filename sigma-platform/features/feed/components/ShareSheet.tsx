import { useCallback, useEffect, useMemo, useRef } from "react";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { GestureHandlerRootView, PanGestureHandler } from "react-native-gesture-handler";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSheetPanResponder } from "../hooks/useSheetPanResponder";
import { useUserSearch, type UserProfile } from "../hooks/useUserSearch";
import { buildShareChatMessages } from "../utils/buildShareChatMessages";
import type { SharePostPayload } from "../types/share.types";
import type { FeedStackParamList } from "../../../navigation/types";
import { shareActions } from "../data/share.data";
import { isBusinessAccountUser } from "../services/companyDetailsService";
import { buildPublicPostUrl } from "../utils/postShareLinks";

const OFF_Y = 620;
const OPEN_Y = 0;

type Props = {
  visible: boolean;
  onClose: () => void;
  /** When null, sheet should not be visible (parent controls visibility). */
  sharePayload: SharePostPayload | null;
  /** Optional custom share navigation for non-feed contexts (e.g. Reels tab). */
  onShareToUser?: (user: UserProfile, payload: SharePostPayload) => void;
};

export default function ShareSheet({ visible, onClose, sharePayload, onShareToUser }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const { users, query, setQuery, loading, error, allUsers } = useUserSearch({ seedOnEmptyQuery: true });
  const translateY = useRef(new Animated.Value(OFF_Y)).current;
  const closingRef = useRef(false);
  const [isBusinessAuthor, setIsBusinessAuthor] = useState(false);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.userName.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q),
    );
  }, [users, query]);

  const recentUsers = filteredUsers.slice(0, 4);

  const closeSheet = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    Animated.timing(translateY, {
      toValue: OFF_Y,
      duration: 220,
      useNativeDriver: true,
    }).start(({ finished }) => {
      closingRef.current = false;
      if (finished) onClose();
    });
  }, [onClose, translateY]);

  const sheetPan = useSheetPanResponder({
    translateY,
    visible,
    openY: OPEN_Y,
    offY: OFF_Y,
    closeThreshold: 130,
    velocityClose: 900,
    closeSheet,
  });

  useEffect(() => {
    if (visible) {
      closingRef.current = false;
      translateY.setValue(OFF_Y);
      Animated.spring(translateY, {
        toValue: OPEN_Y,
        useNativeDriver: true,
        friction: 8,
        tension: 50,
      }).start();
    } else {
      translateY.setValue(OFF_Y);
      setQuery("");
    }
  }, [visible, translateY, setQuery]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const isBusiness = await isBusinessAccountUser(sharePayload?.authorUserId);
      if (mounted) setIsBusinessAuthor(isBusiness);
    })();
    return () => {
      mounted = false;
    };
  }, [sharePayload?.authorUserId]);

  const backdropOpacity = translateY.interpolate({
    inputRange: [OPEN_Y, OFF_Y],
    outputRange: [0.4, 0],
    extrapolate: "clamp",
  });

  const openChatWithShare = useCallback(
    (u: UserProfile) => {
      if (!sharePayload) return;
      if (onShareToUser) {
        onShareToUser(u, sharePayload);
        onClose();
        return;
      }
      const initialMessages = buildShareChatMessages(sharePayload);
      navigation.navigate("Chat", {
        chatId: String(u.profileId),
        peerName: u.userName || u.fullName,
        peerAvatarUrl: u.profileImage ?? undefined,
        initialMessages,
      });
      onClose();
    },
    [navigation, onClose, onShareToUser, sharePayload],
  );

  const kindLabel = sharePayload?.contentType === "reel" ? "reel" : "post";

  const postUrl = sharePayload ? buildPublicPostUrl(sharePayload.postId) : "";
  const shareMessage = sharePayload
    ? `${sharePayload.caption ? `${sharePayload.caption.slice(0, 200)}${sharePayload.caption.length > 200 ? "…" : ""}\n\n` : ""}${postUrl}`
    : "";

  const onFooterAction = useCallback(
    async (label: string) => {
      if (!sharePayload) return;
      try {
        if (label === "Copy Link") {
          await Clipboard.setStringAsync(postUrl);
          Alert.alert("Copied", "Post link copied to clipboard.");
          return;
        }
        if (label === "WhatsApp") {
          const url = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
          const can = await Linking.canOpenURL(url);
          if (can) await Linking.openURL(url);
          else await Share.share({ message: shareMessage });
          return;
        }
        if (label === "Messenger") {
          await Share.share({ message: shareMessage });
          return;
        }
        if (label === "Stories") {
          Alert.alert("Stories", "Open Create → Story to share this to your story ring.");
          return;
        }
        if (label === "More") {
          await Share.share({
            title: `Sigma ${kindLabel}`,
            message: shareMessage,
            url: Platform.OS === "ios" ? postUrl : undefined,
          });
        }
      } catch (e) {
        console.warn("Share action failed", e);
        Alert.alert("Share", "Could not complete this action.");
      }
    },
    [kindLabel, postUrl, shareMessage, sharePayload],
  );

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.gestureRoot}>
        <View style={styles.overlay}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
            <Pressable style={StyleSheet.absoluteFillObject} onPress={closeSheet} />
          </Animated.View>
          <PanGestureHandler
            enabled={sheetPan.panEnabled}
            onGestureEvent={sheetPan.onGestureEvent}
            onHandlerStateChange={sheetPan.onHandlerStateChange}
            activeOffsetY={[-1, 12]}
            failOffsetX={[-24, 24]}
          >
            <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
              <View style={styles.sheetBody}>
                <View style={styles.sheetTop}>
                  <View style={styles.handle} />
                  <Text style={styles.sheetTitle}>Share {kindLabel}</Text>
                  <Text style={styles.sheetHint}>Choose someone to open chat and send this {kindLabel}.</Text>
                  <View style={styles.searchWrap}>
                    <Text style={styles.searchIcon}>⌕</Text>
                    <TextInput
                      value={query}
                      onChangeText={setQuery}
                      placeholder="Search people…"
                      placeholderTextColor="rgba(63,71,82,0.6)"
                      style={styles.searchInput}
                    />
                  </View>
                  {isBusinessAuthor && sharePayload?.authorUserId ? (
                    <Pressable
                      style={styles.businessQueryBtn}
                      onPress={() => {
                        if (!sharePayload?.authorUserId) return;
                        const author = allUsers.find((u) => u.id === sharePayload.authorUserId);
                        const chatId =
                          author?.profileId != null
                            ? String(author.profileId)
                            : String(sharePayload.authorUserId);
                        navigation.navigate("Chat", {
                          chatId,
                          peerName: sharePayload.authorUsername ? `@${sharePayload.authorUsername}` : "Business",
                          initialMessages: [`[Business Query] Hi, I have a question about your ${kindLabel}.`],
                        });
                        onClose();
                      }}
                    >
                      <Text style={styles.businessQueryText}>Send query to business</Text>
                    </Pressable>
                  ) : null}
                </View>

                <View style={styles.middle}>
                  {loading ? (
                    <View style={styles.centerPad}>
                      <ActivityIndicator color="#0095F6" />
                      <Text style={styles.muted}>Loading people…</Text>
                    </View>
                  ) : error ? (
                    <View style={styles.centerPad}>
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  ) : null}

                  {!loading && !error && recentUsers.length > 0 ? (
                    <View style={styles.recentWrap}>
                      <Text style={styles.recentLabel}>Recent</Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.recentRow}
                      >
                        {recentUsers.map((u) => (
                          <Pressable
                            key={`recent-${u.profileId}`}
                            style={styles.recentItem}
                            onPress={() => openChatWithShare(u)}
                          >
                            {u.profileImage ? (
                              <Image source={{ uri: u.profileImage }} style={styles.avatarSm} />
                            ) : (
                              <View style={[styles.avatarSm, styles.avatarPlaceholder]} />
                            )}
                            <Text style={styles.recentName} numberOfLines={1}>
                              {u.userName}
                            </Text>
                          </Pressable>
                        ))}
                      </ScrollView>
                    </View>
                  ) : null}

                  <ScrollView
                    style={styles.contactListScroll}
                    contentContainerStyle={[
                      styles.contactListContent,
                      filteredUsers.length === 0 && styles.contactListContentEmpty,
                    ]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    onScroll={sheetPan.onScroll}
                    scrollEventThrottle={16}
                    bounces
                    nestedScrollEnabled
                  >
                    {!loading && !error && filteredUsers.length === 0 ? (
                      <View style={styles.emptyState}>
                        <Text style={styles.emptyTitle}>No people found</Text>
                        <Text style={styles.emptySubtitle}>
                          Try another search, or check that others have profiles on the server.
                        </Text>
                      </View>
                    ) : null}
                    {!loading && !error
                      ? filteredUsers.map((u) => (
                          <Pressable
                            key={String(u.profileId)}
                            style={styles.contactItem}
                            onPress={() => openChatWithShare(u)}
                          >
                            <View style={styles.contactLeft}>
                              {u.profileImage ? (
                                <Image source={{ uri: u.profileImage }} style={styles.avatarLg} />
                              ) : (
                                <View style={[styles.avatarLg, styles.avatarPlaceholder]} />
                              )}
                              <View>
                                <Text style={styles.contactName}>{u.fullName || u.userName}</Text>
                                <Text style={styles.contactHandle}>@{u.userName}</Text>
                              </View>
                            </View>
                            <Text style={styles.sendChevron}>→</Text>
                          </Pressable>
                        ))
                      : null}
                  </ScrollView>
                </View>

                <View style={styles.footer}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.actionsRow}>
                    {shareActions.map((action) => (
                      <Pressable
                        key={action.label}
                        style={styles.actionItem}
                        onPress={() => void onFooterAction(action.label)}
                        disabled={!sharePayload}
                      >
                        <View style={styles.actionCircle}>
                          <Text style={styles.actionIcon}>{action.icon}</Text>
                        </View>
                        <Text style={styles.actionLabel}>{action.label}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              </View>
            </Animated.View>
          </PanGestureHandler>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  gestureRoot: { flex: 1 },
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "#000000" },
  sheet: {
    height: "68%",
    maxHeight: "85%",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: "hidden",
  },
  sheetBody: { flex: 1, flexDirection: "column", minHeight: 0 },
  middle: { flex: 1, minHeight: 0 },
  sheetTop: {
    flexShrink: 0,
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(191,199,212,0.35)",
  },
  handle: { width: 40, height: 4, borderRadius: 99, backgroundColor: "#E2E2E2", alignSelf: "center", marginBottom: 10 },
  sheetTitle: { fontSize: 18, fontWeight: "800", color: "#0F172A", textAlign: "center" },
  sheetHint: { fontSize: 13, color: "#64748B", textAlign: "center", marginBottom: 12, lineHeight: 18 },
  searchWrap: {
    borderRadius: 999,
    backgroundColor: "#F3F3F4",
    paddingHorizontal: 14,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchIcon: { fontSize: 16, color: "#3F4752" },
  searchInput: { flex: 1, fontSize: 14, color: "#1A1C1C" },
  businessQueryBtn: {
    marginTop: 10,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  businessQueryText: { fontSize: 12, fontWeight: "800", color: "#1D4ED8" },
  recentWrap: { paddingHorizontal: 24, paddingTop: 10 },
  recentLabel: { fontSize: 12, fontWeight: "700", color: "#64748B", marginBottom: 8, textTransform: "uppercase" },
  recentRow: { gap: 10, paddingBottom: 8 },
  recentItem: { width: 72, alignItems: "center", gap: 6 },
  recentName: { fontSize: 11, color: "#334155", textAlign: "center" },
  avatarSm: { width: 56, height: 56, borderRadius: 28 },
  avatarLg: { width: 52, height: 52, borderRadius: 26 },
  avatarPlaceholder: { backgroundColor: "#E2E8F0" },
  contactListScroll: { flex: 1 },
  contactListContent: { paddingHorizontal: 24, paddingBottom: 8 },
  contactListContentEmpty: { flexGrow: 1, justifyContent: "center", minHeight: 200 },
  centerPad: { padding: 24, alignItems: "center", gap: 8 },
  muted: { fontSize: 13, color: "#64748B" },
  errorText: { fontSize: 14, color: "#DC2626", textAlign: "center" },
  emptyState: { paddingVertical: 24 },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: "#64748B", textAlign: "center" },
  emptySubtitle: {
    marginTop: 6,
    fontSize: 13,
    color: "#94A3B8",
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  contactItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
  },
  contactLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  contactName: { fontSize: 14, fontWeight: "700", color: "#1A1C1C" },
  contactHandle: { fontSize: 12, color: "#3F4752" },
  sendChevron: { fontSize: 18, color: "#0095F6", fontWeight: "700" },
  footer: {
    flexShrink: 0,
    backgroundColor: "rgba(243,243,244,0.45)",
    borderTopWidth: 1,
    borderTopColor: "rgba(191,199,212,0.2)",
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 20,
  },
  actionsRow: { gap: 18, paddingRight: 24 },
  actionItem: { width: 72, alignItems: "center", gap: 8 },
  actionCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(191,199,212,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  actionIcon: { fontSize: 22, color: "#1A1C1C" },
  actionLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#1A1C1C",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    textAlign: "center",
  },
});
