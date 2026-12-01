import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEffect, useRef } from "react";
import { StatusBar } from "expo-status-bar";
import { useGroupChat, type GroupDisplayMessage } from "../hooks/useGroupChat";
import type { FeedStackParamList } from "../../../navigation/types";
import { useAuth } from "../../../navigation/AuthContext";
import { upsertGroupConversation } from "../utils/groupConversationsStorage";
import { formatChatTime } from "../../../utils/formatChatTime";
import { formatChatDateDivider, isSameCalendarDay } from "../../../utils/formatChatDateDivider";
import { colorForSenderKey } from "../../../utils/senderNameColor";
import { ChatRef } from "../../../utils/whatsappChatTheme";

const BUBBLE_R = 18;
const PEER_AVATAR = 34;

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

function isNewReceivedCluster(
  message: GroupDisplayMessage,
  prev: GroupDisplayMessage | null,
  index: number,
): boolean {
  if (message.type === "sent") return false;
  if (index === 0) return true;
  if (!prev) return true;
  if (prev.type === "sent") return true;
  const a = (prev.senderLabel ?? "").trim();
  const b = (message.senderLabel ?? "").trim();
  return a !== b;
}

function displaySenderLabel(m: GroupDisplayMessage): string {
  const s = m.senderLabel?.trim();
  if (s) return s;
  return "Member";
}

export default function GroupChatScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const route = useRoute<RouteProp<FeedStackParamList, "GroupChat">>();
  const { roomId, groupName, memberIds } = route.params;
  const { user } = useAuth();
  const myProfileId = user ? String((user as any).profileId ?? "") : "";

  const { messages, draft, setDraft, sendMessage, sending, connected, error } = useGroupChat(roomId);

  const scrollRef = useRef<ScrollView>(null);
  const memberCount = memberIds.length + 1;

  useEffect(() => {
    if (!myProfileId || !roomId) return;
    void upsertGroupConversation(myProfileId, { roomId, groupName, memberIds });
  }, [myProfileId, roomId, groupName, memberIds]);

  const renderMetaBelow = (message: GroupDisplayMessage, isSent: boolean) => {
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
        <View style={styles.headerUser}>
          <View style={styles.groupIconRing}>
            <View style={styles.groupIconInner}>
              <Text style={styles.groupIconGlyph}>👥</Text>
            </View>
          </View>
          <View style={styles.headerTitles}>
            <Text style={styles.headerName} numberOfLines={1}>
              {groupName}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {connected ? `You and ${Math.max(0, memberCount - 1)} others` : "connecting…"} · #{roomId}
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Pressable style={styles.iconBtn} hitSlop={8}>
            <Text style={styles.headerActionGlyph}>📞</Text>
          </Pressable>
          <Pressable style={styles.iconBtn} hitSlop={8}>
            <Text style={styles.headerActionGlyph}>📹</Text>
          </Pressable>
          <Pressable style={styles.iconBtn} hitSlop={8}>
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
            <Text style={styles.emptyText}>No messages yet — say hello to the group!</Text>
          </View>
        ) : null}

        {messages.map((message, index) => {
          const isSent = message.type === "sent";
          const failed = message.status === "failed";
          const prev = index > 0 ? messages[index - 1] : null;
          const ts = message.timestamp ?? 0;
          const prevTs = prev?.timestamp ?? 0;
          const showDayChip =
            index === 0 || (ts > 0 && prevTs > 0 && !isSameCalendarDay(ts, prevTs));
          const newCluster = isNewReceivedCluster(message, prev, index);
          const showPeer = !isSent && newCluster;
          const senderKey = (message.senderLabel ?? "unknown").trim();
          const nameColor = colorForSenderKey(senderKey);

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
                    {message.imageUrl ? (
                      <View>
                        <View style={[styles.bubbleBase, styles.bubbleSent, failed && styles.bubbleFailed]}>
                          <View style={styles.imageOuter}>
                            <Image
                              source={{ uri: message.imageUrl }}
                              style={styles.bubbleImage}
                              resizeMode="cover"
                            />
                          </View>
                        </View>
                        {renderMetaBelow(message, true)}
                      </View>
                    ) : (
                      <View>
                        <View style={bubbleSent}>
                          <Text style={styles.bubbleText} selectable>
                            {message.text}
                          </Text>
                        </View>
                        {renderMetaBelow(message, true)}
                      </View>
                    )}
                  </View>
                </View>
              ) : (
                <View style={styles.rowRecv}>
                  <View style={styles.peerSlot}>
                    {showPeer ? (
                      <View style={styles.peerAvatarPh}>
                        <Text style={styles.peerAvatarTxt}>
                          {displaySenderLabel(message).charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.peerSpacer} />
                    )}
                  </View>
                  <View style={styles.colRecv}>
                    {message.imageUrl ? (
                      <View>
                        <View style={[styles.bubbleBase, styles.bubbleRecv, failed && styles.bubbleFailed]}>
                          {newCluster ? (
                            <Text style={[styles.senderName, { color: nameColor }]} numberOfLines={1}>
                              {displaySenderLabel(message)}
                            </Text>
                          ) : null}
                          <View style={styles.imageOuter}>
                            <Image
                              source={{ uri: message.imageUrl }}
                              style={styles.bubbleImage}
                              resizeMode="cover"
                            />
                          </View>
                        </View>
                        {renderMetaBelow(message, false)}
                      </View>
                    ) : (
                      <View>
                        <View style={bubbleRecv}>
                          {newCluster ? (
                            <Text style={[styles.senderName, { color: nameColor }]} numberOfLines={1}>
                              {displaySenderLabel(message)}
                            </Text>
                          ) : null}
                          <Text style={styles.bubbleText} selectable>
                            {message.text}
                          </Text>
                        </View>
                        {renderMetaBelow(message, false)}
                      </View>
                    )}
                  </View>
                </View>
              )}
            </View>
          );
        })}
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
        <Pressable style={styles.attachBtn} hitSlop={8}>
          <Text style={styles.attachPlus}>＋</Text>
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
          style={[styles.sendBtn, (sending || !draft.trim()) && styles.sendBtnDisabled]}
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
  backGlyph: { fontSize: 32, color: ChatRef.icon, marginTop: -2, fontWeight: "300" },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerUser: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 },
  groupIconRing: {
    borderWidth: 2,
    borderColor: ChatRef.icon,
    borderRadius: 22,
    padding: 1,
  },
  groupIconInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#E8F0FF",
    alignItems: "center",
    justifyContent: "center",
  },
  groupIconGlyph: { fontSize: 18 },
  headerTitles: { flex: 1, minWidth: 0 },
  headerName: { fontSize: 17, fontWeight: "600", color: ChatRef.headerText },
  headerSub: { fontSize: 12, color: ChatRef.headerSubtle, marginTop: 2 },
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
  emptyWrap: { alignItems: "center", paddingTop: 60, paddingHorizontal: 24 },
  emptyText: { color: "#8E8E93", fontSize: 15, textAlign: "center" },

  rowSent: { width: "100%", flexDirection: "row", justifyContent: "flex-end", marginBottom: 6 },
  colSent: { maxWidth: "78%", alignItems: "flex-end" },
  rowRecv: { width: "100%", flexDirection: "row", alignItems: "flex-end", marginBottom: 6 },
  peerSlot: { width: PEER_AVATAR + 6, alignItems: "center" },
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
  colRecv: { flex: 1, maxWidth: "78%" },

  senderName: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 4,
  },
  bubbleBase: {
    borderRadius: BUBBLE_R,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxWidth: "100%",
  },
  bubbleRecv: {
    backgroundColor: ChatRef.incoming,
    borderBottomLeftRadius: 4,
  },
  bubbleSent: {
    backgroundColor: ChatRef.outgoing,
    borderBottomRightRadius: 4,
  },
  bubbleFailed: { borderWidth: 1, borderColor: "rgba(220,38,38,0.4)" },
  bubbleText: { fontSize: 16, lineHeight: 21, color: ChatRef.textPrimary },
  imageOuter: { borderRadius: 12, overflow: "hidden" },
  bubbleImage: { width: 220, minHeight: 120, maxHeight: 240, backgroundColor: "#E5E5EA" },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
    minHeight: 16,
  },
  metaRowSent: { alignSelf: "flex-end" },
  metaRowRecv: { alignSelf: "flex-start" },
  metaTime: { fontSize: 11, color: ChatRef.timeMeta, fontWeight: "500" },
  ticks: { fontSize: 11, lineHeight: 14, fontWeight: "600" },
  failedMark: { color: "#DC2626", fontWeight: "800" },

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
  sendPlane: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});
