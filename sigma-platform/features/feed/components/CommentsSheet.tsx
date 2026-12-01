import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { GestureHandlerRootView, PanGestureHandler } from "react-native-gesture-handler";
import type { EngagementComment } from "../../engagement/types/engagement.types";
import { EmptyState, ErrorState, InlineLoader } from "../../shared/components";
import { useUserSearch, type UserProfile } from "../hooks/useUserSearch";
import { useSheetPanResponder } from "../hooks/useSheetPanResponder";
import { applyMentionToText, getActiveMentionAtCursor, type MentionRange } from "../utils/commentMentions";
import type { FeedStackParamList } from "../../../navigation/types";
import { renderMentionText } from "../utils/renderMentionText";
import { clearCommentDraft, loadCommentDraft, saveCommentDraft } from "../utils/commentDraftStorage";

const OFF_Y = 560;
const OPEN_Y = 0;

type Props = {
  visible: boolean;
  onClose: () => void;
  comments: EngagementComment[];
  onAddComment: (text: string) => void | Promise<void>;
  /** When set, compose text is restored / debounced-persisted locally with a short TTL (no server drafts). */
  draftPostId?: string | null;
  title?: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  hasMore?: boolean;
  onLoadMore?: () => void;
  /** Toggles like via API; parent should use `useCommentsSheet().toggleCommentLike`. */
  onToggleCommentLike?: (id: string) => void | Promise<void>;
  /** When present, show "Send as query" flow and route to this business DM. */
  queryTarget?: {
    userName: string;
    displayName?: string;
    chatId?: string;
  } | null;
};

export default function CommentsSheet({
  visible,
  onClose,
  comments,
  onAddComment,
  draftPostId = null,
  title = "Comments",
  loading = false,
  error = null,
  onRetry,
  hasMore = false,
  onLoadMore,
  onToggleCommentLike,
  queryTarget = null,
}: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const [inputValue, setInputValue] = useState("");
  const [sendAsQuery, setSendAsQuery] = useState(false);
  const [posting, setPosting] = useState(false);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [activeMention, setActiveMention] = useState<MentionRange | null>(null);
  const { users, query, setQuery, loading: usersLoading, findUserByUserName } = useUserSearch({ seedOnEmptyQuery: true });
  const translateY = useRef(new Animated.Value(OFF_Y)).current;
  const closingRef = useRef(false);
  const draftSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    const mention = getActiveMentionAtCursor(inputValue, selection.start);
    setActiveMention(mention);
    setQuery(mention?.query ?? "");
  }, [inputValue, selection.start, setQuery]);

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
      setInputValue("");
      setSelection({ start: 0, end: 0 });
      setActiveMention(null);
      setQuery("");
    }
  }, [visible, translateY, setQuery]);

  useEffect(() => {
    if (!visible || !draftPostId) return;
    let cancelled = false;
    void loadCommentDraft(draftPostId).then((draft) => {
      if (!cancelled && draft) {
        setInputValue((prev) => (prev.trim() === "" ? draft : prev));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [visible, draftPostId]);

  useEffect(() => {
    if (!visible || !draftPostId) return;
    if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
    draftSaveTimerRef.current = setTimeout(() => {
      draftSaveTimerRef.current = null;
      void saveCommentDraft(draftPostId, inputValue);
    }, 450);
    return () => {
      if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
    };
  }, [inputValue, visible, draftPostId]);

  const mentionCandidates = query.trim() ? users.slice(0, 8) : users;
  const showMentionSuggestions = visible && !!activeMention && (usersLoading || mentionCandidates.length > 0);

  const onPickMention = (u: UserProfile) => {
    if (!activeMention) return;
    const next = applyMentionToText(inputValue, activeMention, u.userName);
    setInputValue(next.text);
    setSelection({ start: next.cursor, end: next.cursor });
    setActiveMention(null);
    setQuery("");
  };

  const onPressMention = useCallback(
    (taggedUserName: string) => {
      void (async () => {
        const taggedUser = await findUserByUserName(taggedUserName);
        if (!taggedUser) return;
        navigation.navigate("UserProfile", {
          userId: taggedUser.id,
          userName: taggedUser.userName,
          fullName: taggedUser.fullName || taggedUser.userName,
          bio: taggedUser.bio,
          avatarUrl: taggedUser.profileImage ?? undefined,
        });
      })();
    },
    [findUserByUserName, navigation],
  );

  const backdropOpacity = translateY.interpolate({
    inputRange: [OPEN_Y, OFF_Y],
    outputRange: [0.42, 0],
    extrapolate: "clamp",
  });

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
                  <View style={styles.titleRow}>
                    <Text style={styles.title}>{title}</Text>
                  </View>
                </View>

                <ScrollView
                  style={styles.list}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  onScroll={sheetPan.onScroll}
                  scrollEventThrottle={16}
                  bounces
                  nestedScrollEnabled
                >
                  {loading ? <InlineLoader /> : null}
                  {error ? <ErrorState message={error} onRetry={() => onRetry?.()} /> : null}
                  {!loading && !error && comments.length === 0 ? (
                    <EmptyState icon="💬" title="Be the first to comment" description="Start the conversation on this post." />
                  ) : null}
                  {!loading && !error && comments.map((comment) => (
                    <View key={comment.id} style={styles.item}>
                      <View style={styles.avatar} />
                      <View style={styles.body}>
                        <Text style={styles.user}>{comment.user}</Text>
                        <Text style={styles.text}>
                          {renderMentionText(comment.text, onPressMention, styles.mentionText, `sheet-comment-${comment.id}`)}
                        </Text>
                        <View style={styles.metaRow}>
                          <Text style={styles.metaText}>{comment.time}</Text>
                          <Pressable onPress={() => void onToggleCommentLike?.(comment.id)}>
                            <Text style={[styles.metaAction, comment.liked && styles.likedAction]}>
                              {comment.liked ? "Unlike" : "Like"}
                            </Text>
                          </Pressable>
                          <Pressable>
                            <Text style={styles.metaAction}>Reply</Text>
                          </Pressable>
                          <Text style={styles.metaText}>{comment.repliesCount ?? 0} replies</Text>
                          <Text style={styles.metaText}>{comment.likes ?? "0"} likes</Text>
                        </View>
                      </View>
                    </View>
                  ))}
                  {!loading && !error && hasMore && onLoadMore ? (
                    <Pressable onPress={onLoadMore} style={styles.loadMore}>
                      <Text style={styles.loadMoreText}>Load more comments</Text>
                    </Pressable>
                  ) : null}
                </ScrollView>

                <View style={styles.inputRow}>
                  {showMentionSuggestions ? (
                    <View style={styles.mentionBox}>
                      {usersLoading ? (
                        <Text style={styles.mentionLoading}>Finding users...</Text>
                      ) : (
                        mentionCandidates.map((u) => (
                          <Pressable key={`mention-${u.id}`} style={styles.mentionRow} onPress={() => onPickMention(u)}>
                            <Text style={styles.mentionName}>{u.fullName || u.userName}</Text>
                            <Text style={styles.mentionHandle}>@{u.userName}</Text>
                          </Pressable>
                        ))
                      )}
                    </View>
                  ) : null}
                  <View style={styles.composeRow}>
                    <TextInput
                      value={inputValue}
                      onChangeText={setInputValue}
                      onSelectionChange={(event) => setSelection(event.nativeEvent.selection)}
                      selection={selection}
                      placeholder="Add a comment..."
                      placeholderTextColor="#6B7280"
                      style={styles.input}
                      autoFocus={visible}
                    />
                    <Pressable
                      disabled={posting}
                      onPress={() => {
                        void (async () => {
                          if (posting) return;
                          const text = inputValue.trim();
                          if (!text) return;
                          setPosting(true);
                          try {
                            if (sendAsQuery && queryTarget) {
                              const target = await findUserByUserName(queryTarget.userName);
                              const chatId =
                                queryTarget.chatId ||
                                (target?.profileId != null ? String(target.profileId) : "");
                              if (!chatId) {
                                await Promise.resolve(onAddComment(text));
                                setInputValue("");
                                setSendAsQuery(false);
                                return;
                              }
                              navigation.navigate("Chat", {
                                chatId,
                                peerName:
                                  target?.userName ||
                                  queryTarget.userName ||
                                  queryTarget.displayName ||
                                  target?.fullName ||
                                  `@${queryTarget.userName}`,
                                peerAvatarUrl: target?.profileImage ?? undefined,
                                initialMessages: [`[Business Query] ${text}`],
                              });
                              if (draftPostId) await clearCommentDraft(draftPostId);
                              setInputValue("");
                              setSendAsQuery(false);
                              closeSheet();
                              return;
                            }
                            await Promise.resolve(onAddComment(text));
                            setInputValue("");
                          } finally {
                            setPosting(false);
                          }
                        })();
                      }}
                    >
                      <Text style={[styles.post, posting && styles.postDisabled]}>{posting ? "Posting…" : "Post"}</Text>
                    </Pressable>
                  </View>
                  {queryTarget ? (
                    <Pressable onPress={() => setSendAsQuery((prev) => !prev)}>
                      <Text style={[styles.queryToggle, sendAsQuery && styles.queryToggleActive]}>
                        {sendAsQuery
                          ? `Send as query to ${queryTarget.displayName || `@${queryTarget.userName}`}: ON`
                          : `Send as query to ${queryTarget.displayName || `@${queryTarget.userName}`}`}
                      </Text>
                    </Pressable>
                  ) : null}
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
    height: "65%",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },
  sheetBody: {
    flex: 1,
    flexDirection: "column",
  },
  sheetTop: {
    paddingTop: 10,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },
  handle: { width: 42, height: 4, borderRadius: 99, backgroundColor: "#E2E2E2", alignSelf: "center", marginBottom: 10 },
  titleRow: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 16, fontWeight: "700", color: "#1A1C1C" },
  list: { flex: 1, minHeight: 0 },
  listContent: { padding: 14, gap: 12 },
  item: { flexDirection: "row", gap: 10 },
  avatar: { width: 32, height: 32, borderRadius: 10, backgroundColor: "#DDDDDD" },
  body: { flex: 1, gap: 4 },
  user: { fontSize: 13, fontWeight: "700", color: "#1A1C1C" },
  text: { fontSize: 14, color: "#1A1C1C", lineHeight: 19 },
  mentionText: { color: "#2563EB", fontWeight: "700" },
  metaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 12 },
  metaText: { fontSize: 11, color: "#6B7280", fontWeight: "500" },
  metaAction: { fontSize: 11, color: "#1A1C1C", fontWeight: "700" },
  likedAction: { color: "#3B82F6" },
  inputRow: {
    flexShrink: 0,
    borderTopWidth: 1,
    borderTopColor: "#EEEEEE",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  mentionBox: {
    maxHeight: 180,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
  },
  mentionRow: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  mentionName: { fontSize: 13, color: "#1A1C1C", fontWeight: "700" },
  mentionHandle: { fontSize: 12, color: "#64748B", marginTop: 2 },
  mentionLoading: { paddingHorizontal: 12, paddingVertical: 10, color: "#64748B", fontSize: 12, fontWeight: "600" },
  composeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: { flex: 1, backgroundColor: "#F3F3F4", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: "#1A1C1C" },
  post: { color: "#0061A3", fontWeight: "700", fontSize: 14 },
  postDisabled: { color: "#94A3B8" },
  queryToggle: { color: "#64748B", fontSize: 12, fontWeight: "600", marginTop: 2 },
  queryToggleActive: { color: "#2563EB" },
  loadMore: { alignItems: "center", paddingVertical: 6 },
  loadMoreText: { color: "#64748B", fontSize: 12, fontWeight: "700" },
});
