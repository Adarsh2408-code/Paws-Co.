import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { useEjabberdChat, type ChatDisplayMessage } from "../hooks/useEjabberdChat";
import { useUserSearch } from "../hooks/useUserSearch";
import { SharedPostChatCard } from "../components/SharedPostChatCard";
import { StoryReplyChatCard } from "../components/StoryReplyChatCard";
import type { FeedStackParamList } from "../../../navigation/types";
import { formatChatTime } from "../../../utils/formatChatTime";
import { formatChatDateDivider, isSameCalendarDay } from "../../../utils/formatChatDateDivider";
import { ChatRef } from "../../../utils/whatsappChatTheme";

function tickText(status?: "sent" | "delivered" | "seen" | "failed"): string {
  if (status === "failed") return "";
  if (status === "delivered" || status === "seen") return "✔✔";
  if (status === "sent") return "✔";
  return "✔";
}

function tickColor(status?: "sent" | "delivered" | "seen" | "failed") {
  if (status === "failed") return ChatRef.tickSent;
  if (status === "seen") return ChatRef.tickSeen;
  return ChatRef.tickSent;
}

const BUBBLE_R = 18;
const PEER_AVATAR = 34;
const LONG_PRESS_DELETE_MS = 420;

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const route = useRoute<RouteProp<FeedStackParamList, "Chat">>();
  const { chatId, peerName, peerAvatarUrl } = route.params;
  const { allUsers } = useUserSearch({ seedOnEmptyQuery: true });
  const peerProfile = useMemo(
    () =>
      allUsers.find(
        (p) =>
          String(p.profileId) === String(chatId) ||
          String(p.id) === String(chatId) ||
          (p.userName && p.userName.toLowerCase() === String(chatId).toLowerCase()),
      ),
    [allUsers, chatId],
  );
  /** Ejabberd + poll API always use numeric UserDetails.Id; chatId may be profile id, Identity id, or handle. */
  const ejabberdPeerKey = useMemo(
    () => (peerProfile?.profileId != null ? String(peerProfile.profileId) : String(chatId)),
    [peerProfile?.profileId, chatId],
  );
  const headerName =
    (peerName && peerName.trim()) ||
    peerProfile?.userName?.trim() ||
    peerProfile?.fullName?.trim() ||
    `User ${chatId}`;
  const headerAvatar = peerAvatarUrl || peerProfile?.profileImage || undefined;
  const [initialShareLines] = useState(() =>
    (route.params.initialMessages ?? []).map((s) => s.trim()).filter((s) => s.length > 0),
  );

  const {
    messages,
    draft,
    setDraft,
    sendMessage,
    pickAndSendImage,
    retryMessage,
    deleteMyMessage,
    sending,
    uploadingImage,
    isPeerTyping,
    error,
  } = useEjabberdChat(ejabberdPeerKey, initialShareLines.length > 0 ? initialShareLines : undefined);

  const scrollRef = useRef<ScrollView>(null);
  const typingDotAnims = useRef([
    new Animated.Value(0.35),
    new Animated.Value(0.35),
    new Animated.Value(0.35),
  ]).current;

  useEffect(() => {
    if (!isPeerTyping) return;
    const loops = typingDotAnims.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 120),
          Animated.timing(dot, { toValue: 1, duration: 260, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0.35, duration: 260, useNativeDriver: true }),
          Animated.delay(220),
        ]),
      ),
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [isPeerTyping, typingDotAnims]);

  const promptDeleteSentMessage = useCallback(
    (message: ChatDisplayMessage) => {
      if (message.type !== "sent") return;
      Alert.alert(
        "Delete message?",
        "Remove this message from your phone. The other person may still see it.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: () => void deleteMyMessage(message.id) },
        ],
      );
    },
    [deleteMyMessage],
  );

  const renderMetaBelow = (message: ChatDisplayMessage, isSent: boolean) => {
    const failed = message.status === "failed";
    return (
      <View style={[styles.metaRow, isSent ? styles.metaRowSent : styles.metaRowRecv]}>
        <Text style={styles.metaTime}>{formatChatTime(message.timestamp)}</Text>
        {isSent ? (
          failed ? (
            <Text style={styles.failedMark}>!</Text>
          ) : (
            <Text style={[styles.ticks, { color: tickColor(message.status) }]}>{tickText(message.status)}</Text>
          )
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar style={ChatRef.statusBar} />

      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 10),
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: ChatRef.headerBorder,
          },
        ]}
      >
        <Pressable onPress={() => navigation.goBack()} style={styles.iconBtn} hitSlop={8}>
          <Text style={styles.backGlyph}>‹</Text>
        </Pressable>
        <Pressable style={styles.headerUser} onPress={() => navigation.navigate("ChatDetails", { chatId })}>
          {headerAvatar ? (
            <Image source={{ uri: headerAvatar }} style={styles.headerAvatarImg} />
          ) : (
            <View style={styles.headerAvatarPh}>
              <Text style={styles.headerAvatarTxt}>{headerName.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <Text style={styles.headerName} numberOfLines={1}>
            {headerName}
          </Text>
        </Pressable>
        <View style={styles.headerActions}>
          <Pressable style={styles.iconBtn} hitSlop={8}>
            <Text style={styles.headerActionGlyph}>📞</Text>
          </Pressable>
          <Pressable style={styles.iconBtn} hitSlop={8}>
            <Text style={styles.headerActionGlyph}>📹</Text>
          </Pressable>
          <Pressable style={styles.iconBtn} onPress={() => navigation.navigate("ChatDetails", { chatId })} hitSlop={8}>
            <Text style={styles.headerActionGlyphMenu}>⋮</Text>
          </Pressable>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      ) : null}

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.messages}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled"
      >
        {messages.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>No messages yet. Say hello!</Text>
          </View>
        ) : null}

        {messages.map((message, index) => {
          const isSent = message.type === "sent";
          const failed = message.status === "failed";
          const isPostShare = !!message.postShare;
          const isStoryReply = !!message.storyReply;
          const isImage = !!message.imageUrl && !isPostShare;
          const prev = index > 0 ? messages[index - 1] : null;
          const ts = message.timestamp ?? 0;
          const prevTs = prev?.timestamp ?? 0;
          const showDayChip =
            index === 0 || (ts > 0 && prevTs > 0 && !isSameCalendarDay(ts, prevTs));
          const showPeerAvatar = !isSent && (index === 0 || prev?.type === "sent");

          const bubbleRecv = [styles.bubbleBase, styles.bubbleRecv, failed && styles.bubbleFailed];
          const bubbleSent = [styles.bubbleBase, styles.bubbleSent, failed && styles.bubbleFailed];

          return (
            <View key={message.id}>
              {showDayChip && ts > 0 ? (
                <View style={styles.datePill}>
                  <Text style={styles.datePillText}>{formatChatDateDivider(ts)}</Text>
                </View>
              ) : null}

              {isSent ? (
                <View style={styles.rowSent}>
                  <View style={styles.colSent}>
                    {isPostShare ? (
                      <Pressable
                        onLongPress={() => promptDeleteSentMessage(message)}
                        delayLongPress={LONG_PRESS_DELETE_MS}
                      >
                        <View style={[styles.cardShell, styles.shellSent]}>
                          <SharedPostChatCard
                            data={message.postShare!}
                            isSent={isSent}
                            failed={failed}
                            onPressFailed={() => retryMessage(message.id)}
                            onPressPost={(postId) => navigation.navigate("PostDetails", { postId })}
                          />
                          {renderMetaBelow(message, true)}
                        </View>
                      </Pressable>
                    ) : isStoryReply ? (
                      <Pressable
                        onLongPress={() => promptDeleteSentMessage(message)}
                        delayLongPress={LONG_PRESS_DELETE_MS}
                      >
                        <View style={[styles.cardShell, styles.shellSent]}>
                          <StoryReplyChatCard
                            data={message.storyReply!}
                            isSent={isSent}
                            failed={failed}
                            onPressFailed={() => retryMessage(message.id)}
                          />
                          {renderMetaBelow(message, true)}
                        </View>
                      </Pressable>
                    ) : isImage ? (
                      <View style={styles.shellSent}>
                        <Pressable
                          onPress={() => failed && retryMessage(message.id)}
                          onLongPress={() => promptDeleteSentMessage(message)}
                          delayLongPress={LONG_PRESS_DELETE_MS}
                          style={styles.imageOuter}
                        >
                          <Image source={{ uri: message.imageUrl }} style={styles.chatImage} resizeMode="cover" />
                          {failed ? (
                            <View style={styles.imageOverlay}>
                              <Text style={styles.imageOverlayText}>Failed — tap to retry</Text>
                            </View>
                          ) : null}
                        </Pressable>
                        {renderMetaBelow(message, true)}
                      </View>
                    ) : (
                      <View>
                        <Pressable
                          onPress={() => failed && retryMessage(message.id)}
                          onLongPress={() => promptDeleteSentMessage(message)}
                          delayLongPress={LONG_PRESS_DELETE_MS}
                          style={bubbleSent}
                        >
                          <Text style={styles.bubbleText} selectable>
                            {message.text}
                          </Text>
                        </Pressable>
                        {renderMetaBelow(message, true)}
                      </View>
                    )}
                  </View>
                </View>
              ) : (
                <View style={styles.rowRecv}>
                  <View style={styles.peerSlot}>
                    {showPeerAvatar ? (
                      headerAvatar ? (
                        <Image source={{ uri: headerAvatar }} style={styles.peerAvatar} />
                      ) : (
                        <View style={styles.peerAvatarPh}>
                          <Text style={styles.peerAvatarTxt}>{headerName.charAt(0).toUpperCase()}</Text>
                        </View>
                      )
                    ) : (
                      <View style={styles.peerSpacer} />
                    )}
                  </View>
                  <View style={styles.colRecv}>
                    {isPostShare ? (
                      <View style={[styles.cardShell, styles.shellRecv]}>
                        <SharedPostChatCard
                          data={message.postShare!}
                          isSent={isSent}
                          failed={failed}
                          onPressFailed={() => retryMessage(message.id)}
                          onPressPost={(postId) => navigation.navigate("PostDetails", { postId })}
                        />
                        {renderMetaBelow(message, false)}
                      </View>
                    ) : isStoryReply ? (
                      <View style={[styles.cardShell, styles.shellRecv]}>
                        <StoryReplyChatCard
                          data={message.storyReply!}
                          isSent={isSent}
                          failed={failed}
                          onPressFailed={() => retryMessage(message.id)}
                        />
                        {renderMetaBelow(message, false)}
                      </View>
                    ) : isImage ? (
                      <View style={styles.shellRecv}>
                        <Pressable onPress={() => failed && retryMessage(message.id)} style={styles.imageOuter}>
                          <Image source={{ uri: message.imageUrl }} style={styles.chatImage} resizeMode="cover" />
                          {failed ? (
                            <View style={styles.imageOverlay}>
                              <Text style={styles.imageOverlayText}>Failed — tap to retry</Text>
                            </View>
                          ) : null}
                        </Pressable>
                        {renderMetaBelow(message, false)}
                      </View>
                    ) : (
                      <View>
                        <Pressable
                          disabled={!failed}
                          onPress={() => failed && retryMessage(message.id)}
                          style={bubbleRecv}
                        >
                          <Text style={styles.bubbleText} selectable>
                            {message.text}
                          </Text>
                        </Pressable>
                        {renderMetaBelow(message, false)}
                      </View>
                    )}
                  </View>
                </View>
              )}
            </View>
          );
        })}

        {uploadingImage ? (
          <View style={styles.uploadIndicator}>
            <ActivityIndicator size="small" color={ChatRef.sendActive} />
            <Text style={styles.uploadText}>Uploading image…</Text>
          </View>
        ) : null}

        {isPeerTyping ? (
          <View style={styles.rowRecv}>
            <View style={styles.peerSlot}>
              <View style={styles.peerSpacer} />
            </View>
            <View style={styles.colRecv}>
              <View style={[styles.bubbleBase, styles.bubbleRecv, styles.typingBubble]}>
                <View style={styles.typingDotsRow}>
                  {typingDotAnims.map((anim, idx) => (
                    <Animated.View
                      key={`typing-dot-${idx}`}
                      style={[styles.typingDot, { opacity: anim, transform: [{ scale: anim }] }]}
                    />
                  ))}
                </View>
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.inputBar,
          {
            paddingBottom: Math.max(insets.bottom, 10),
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: ChatRef.inputBorder,
            backgroundColor: ChatRef.inputBar,
          },
        ]}
      >
        <Pressable
          style={styles.attachBtn}
          onPress={pickAndSendImage}
          disabled={uploadingImage || sending}
        >
          {uploadingImage ? (
            <ActivityIndicator size="small" color={ChatRef.icon} />
          ) : (
            <Text style={styles.attachPlus}>＋</Text>
          )}
        </Pressable>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={sendMessage}
          placeholder="Message…"
          placeholderTextColor="#8E8E8E"
          returnKeyType="send"
          blurOnSubmit={false}
          multiline
        />
        <Pressable
          style={[
            styles.sendBtn,
            (sending || !draft.trim()) && styles.sendBtnDisabled,
          ]}
          onPress={sendMessage}
          disabled={sending || !draft.trim()}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.sendPlane}>➤</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ChatRef.chatBackground },

  header: {
    paddingHorizontal: 4,
    paddingBottom: 10,
    backgroundColor: ChatRef.headerBg,
    flexDirection: "row",
    alignItems: "center",
  },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  backGlyph: { fontSize: 32, color: ChatRef.icon, marginTop: -2, fontWeight: "300" },
  headerUser: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 },
  headerAvatarImg: { width: 36, height: 36, borderRadius: 18, backgroundColor: ChatRef.avatarStranger },
  headerAvatarPh: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#E0E0E0",
    alignItems: "center",
    justifyContent: "center",
  },
  headerAvatarTxt: { fontSize: 16, fontWeight: "600", color: "#333" },
  headerName: { flex: 1, fontSize: 17, fontWeight: "600", color: ChatRef.headerText },
  headerActions: { flexDirection: "row", alignItems: "center" },
  headerActionGlyph: { fontSize: 18, opacity: 0.9 },
  headerActionGlyphMenu: { fontSize: 20, color: ChatRef.iconMuted, fontWeight: "700" },

  errorBanner: {
    backgroundColor: ChatRef.errorBanner,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  errorBannerText: { color: "#B91C1C", fontSize: 12, fontWeight: "600" },

  scroll: { flex: 1 },
  messages: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, flexGrow: 1 },

  datePill: {
    alignSelf: "center",
    backgroundColor: ChatRef.datePill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 14,
  },
  datePillText: { fontSize: 12, color: ChatRef.dateText, fontWeight: "500" },
  emptyWrap: { alignItems: "center", paddingTop: 60 },
  emptyText: { color: "#8E8E93", fontSize: 15 },

  rowSent: { width: "100%", flexDirection: "row", justifyContent: "flex-end", marginBottom: 10 },
  colSent: { maxWidth: "78%", alignItems: "flex-end" },
  rowRecv: { width: "100%", flexDirection: "row", alignItems: "flex-end", marginBottom: 10 },
  peerSlot: { width: PEER_AVATAR + 6, alignItems: "center" },
  peerAvatar: { width: PEER_AVATAR, height: PEER_AVATAR, borderRadius: PEER_AVATAR / 2, backgroundColor: "#DDD" },
  peerAvatarPh: {
    width: PEER_AVATAR,
    height: PEER_AVATAR,
    borderRadius: PEER_AVATAR / 2,
    backgroundColor: "#D8D8DC",
    alignItems: "center",
    justifyContent: "center",
  },
  peerAvatarTxt: { fontSize: 15, fontWeight: "600", color: "#3A3A3C" },
  peerSpacer: { width: PEER_AVATAR, height: 1 },
  // No flexGrow — otherwise the column fills the row and incoming bubbles stretch full width.
  colRecv: { maxWidth: "78%", flexShrink: 1 },

  bubbleBase: {
    borderRadius: BUBBLE_R,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: "100%",
  },
  bubbleRecv: {
    backgroundColor: ChatRef.incoming,
    borderBottomLeftRadius: 4,
    alignSelf: "flex-start",
  },
  bubbleSent: {
    backgroundColor: ChatRef.outgoing,
    borderBottomRightRadius: 4,
  },
  bubbleFailed: { borderWidth: 1, borderColor: "rgba(220,38,38,0.4)" },
  bubbleText: { fontSize: 16, lineHeight: 21, color: ChatRef.textPrimary },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
    minHeight: 16,
  },
  metaRowSent: { alignSelf: "flex-end", justifyContent: "flex-end" },
  metaRowRecv: { alignSelf: "flex-start" },
  metaTime: { fontSize: 11, color: ChatRef.timeMeta, fontWeight: "500" },
  ticks: { fontSize: 11, lineHeight: 14, fontWeight: "600" },
  failedMark: { color: "#DC2626", fontWeight: "800" },

  cardShell: { borderRadius: BUBBLE_R, overflow: "hidden", maxWidth: "100%" },
  shellRecv: { backgroundColor: ChatRef.incoming, borderBottomLeftRadius: 4, alignSelf: "flex-start" },
  shellSent: { backgroundColor: ChatRef.outgoing, borderBottomRightRadius: 4, alignSelf: "flex-end" },

  imageOuter: { borderRadius: 12, overflow: "hidden" },
  chatImage: { width: 220, minHeight: 120, maxHeight: 240 },
  imageOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingVertical: 6,
    alignItems: "center",
  },
  imageOverlayText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },

  uploadIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: ChatRef.incoming,
    borderRadius: BUBBLE_R,
    marginTop: 4,
  },
  uploadText: { fontSize: 13, color: ChatRef.textPrimary, fontWeight: "500" },

  typingBubble: { minWidth: 56, minHeight: 34, justifyContent: "center" },
  typingDotsRow: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 6, paddingVertical: 4 },
  typingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#8E8E93" },

  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  attachBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ChatRef.inputField,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  attachPlus: { fontSize: 26, color: ChatRef.icon, fontWeight: "400", marginTop: -2 },
  sendPlane: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    marginHorizontal: 6,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: ChatRef.inputField,
    fontSize: 16,
    color: ChatRef.textPrimary,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ChatRef.sendActive,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  sendBtnDisabled: { backgroundColor: ChatRef.sendDisabled },
});
