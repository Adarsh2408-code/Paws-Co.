import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCommentsSheet } from "../hooks/useCommentsSheet";
import { EmptyState, ErrorState, InlineLoader } from "../../shared/components";
import type { FeedStackParamList } from "../../../navigation/types";
import type { RouteProp } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMemo, useState } from "react";
import { useEffect } from "react";
import { useUserSearch, type UserProfile } from "../hooks/useUserSearch";
import { applyMentionToText, getActiveMentionAtCursor, type MentionRange } from "../utils/commentMentions";
import { renderMentionText } from "../utils/renderMentionText";

export default function CommentsThreadScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const route = useRoute<RouteProp<FeedStackParamList, "CommentsThread">>();
  const { contentId } = route.params;
  const [input, setInput] = useState("");
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [activeMention, setActiveMention] = useState<MentionRange | null>(null);
  const [page, setPage] = useState(1);
  const { comments, loading, error, refresh, submitComment, toggleCommentLike } = useCommentsSheet(contentId);
  const {
    users: mentionUsers,
    query: mentionQuery,
    setQuery: setMentionQuery,
    loading: mentionLoading,
    findUserByUserName,
  } = useUserSearch({ seedOnEmptyQuery: true });
  const visibleComments = useMemo(() => comments.slice(0, page * 10), [comments, page]);

  useEffect(() => {
    const mention = getActiveMentionAtCursor(input, selection.start);
    setActiveMention(mention);
    setMentionQuery(mention?.query ?? "");
  }, [input, selection.start, setMentionQuery]);

  const mentionCandidates = mentionQuery.trim() ? mentionUsers.slice(0, 8) : mentionUsers;
  const showMentionSuggestions = !!activeMention && (mentionLoading || mentionCandidates.length > 0);

  const onPickMention = (u: UserProfile) => {
    if (!activeMention) return;
    const next = applyMentionToText(input, activeMention, u.userName);
    setInput(next.text);
    setSelection({ start: next.cursor, end: next.cursor });
    setActiveMention(null);
    setMentionQuery("");
  };

  const openTaggedUserProfile = (taggedUserName: string) => {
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
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topNav}>
        <View style={styles.topLeft}><Pressable onPress={() => navigation.goBack()}><Text style={styles.topIcon}>←</Text></Pressable><Text style={styles.topTitle}>Comments</Text></View>
        <Pressable style={styles.topSend}><Text style={styles.topSendIcon}>➤</Text></Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.main} showsVerticalScrollIndicator={false}>
        <View style={styles.captionSection}>
          <Image source={{ uri: "https://lh3.googleusercontent.com/aida-public/AB6AXuBnnC7WDN3Gzpzbn8f6mU8tjZwqjVXUBpcWQ0IdOfzwAyxFdcoTqtvtr76uY_jKvdgMZ1NDuljgNCksfURIXTi2B_0YRDaueAE8Fjdfa3V7gxwB1qONbZns-9fbj4s0XytpTinWlj11rnZoio9Pr6W_pTX42n4Q3hHt-ZlyRM90hgdQg1M5zKZ0LhN13-iI0-dlZmYIrmzHqCPcEcpLKqDe2JZ1N-nIU5lzzxuFu7Huw10FRFOIyn-u_dv44IIkDiSjpActJMZmT6Fu" }} style={styles.rootAvatar} />
          <View style={styles.captionBody}><Text style={styles.captionText}><Text style={styles.bold}>elara_curates </Text><Text style={styles.muted}>Capturing the quiet intersection of architecture and morning light. This series is about the textures we often walk past but never truly see. #DigitalCurator #Minimalism</Text></Text><Text style={styles.timeSmall}>2H</Text></View>
        </View>
        <View style={styles.divider} />
        <View style={styles.commentsList}>
          {loading ? <InlineLoader /> : null}
          {error ? (
            <ErrorState
              message={error}
              onRetry={() => {
                setPage(1);
                void refresh();
              }}
            />
          ) : null}
          {!loading && !error && comments.length === 0 ? (
            <EmptyState icon="💬" title="Be the first to comment" description="Your comment starts the conversation." />
          ) : null}
          {visibleComments.map((comment) => (
            <SimpleComment
              key={comment.id}
              avatarUri="https://lh3.googleusercontent.com/aida-public/AB6AXuBkfxk5YQqkJceB8zpz_XJ3cWZk88zQIT8sIOb2HSjFwGDfkYkTaLQU7OlbEDgqCosnys8KeyzwMLUazEA7lYywsk2m5V3vPQbPFZHHdVfWr5Aih5oEAN21fgWLJJHPL0PTRY0obyUR9ijhXqc_I2QtviGRPviIqHqIVwEXfT5yZdqkMitjYlj5ndra-Fb4DN65Y1vlYhZ1oSbNJq5HDkSml6fHckBULfKcktRMkW3NebIw-HKDtU0NpgR3WdyKZXOKbJDzuB6Kmk8z"
              user={comment.user}
              text={comment.text}
              time={comment.time}
              likes={comment.likes}
              liked={comment.liked}
              onToggleLike={() => void toggleCommentLike(comment.id)}
              onPressMention={openTaggedUserProfile}
            />
          ))}
          {visibleComments.length < comments.length ? (
            <Pressable style={styles.moreBtn} onPress={() => setPage((prev) => prev + 1)}>
              <Text style={styles.moreText}>Load more comments</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.inputDock}>
        {showMentionSuggestions ? (
          <View style={styles.mentionBox}>
            {mentionLoading ? (
              <Text style={styles.mentionLoading}>Finding users...</Text>
            ) : (
              mentionCandidates.map((u) => (
                <Pressable key={`thread-mention-${u.id}`} style={styles.mentionRow} onPress={() => onPickMention(u)}>
                  <Text style={styles.mentionName}>{u.fullName || u.userName}</Text>
                  <Text style={styles.mentionHandle}>@{u.userName}</Text>
                </Pressable>
              ))
            )}
          </View>
        ) : null}
        <View style={styles.emojiBar}>{["❤️", "🙌", "🔥", "👏", "😍", "😮", "😢", "😂"].map((emoji) => <Text key={emoji} style={styles.emoji}>{emoji}</Text>)}</View>
        <View style={styles.inputRow}>
          <Image source={{ uri: "https://lh3.googleusercontent.com/aida-public/AB6AXuDExVUsG1_qt_fGIlr679MwLhD0Ec656Dr3RqrQ8XeUU7Gyn0qZhBl3wt_L9g95JyatxtboQVnKL4GWlMO3q89hguI0V6X65FZW0ykoRR_gPkRWxrJLnfC9JQGX27r-9xcCTd0_b12fQc9KHwe0uppViiQzy_NH59rpzvJv4Vax4e7_AC7mY_pMRw-m1oWgHHog5adRsjupV1uGfPMLDC55T9N6ny3HF6zYZzfcdw6Js5LhvFQta9ph13rw7uvTI4kRZfmDbjKCHvWR" }} style={styles.inputAvatar} />
          <View style={styles.inputPill}>
            <TextInput
              autoFocus
              value={input}
              onChangeText={setInput}
              onSelectionChange={(event) => setSelection(event.nativeEvent.selection)}
              selection={selection}
              placeholder="Add a comment..."
              placeholderTextColor="rgba(63,71,82,0.5)"
              style={styles.input}
            />
            <Pressable
              onPress={() => {
                const text = input.trim();
                if (!text) return;
                void (async () => {
                  try {
                    await submitComment(text);
                    setInput("");
                  } catch {
                    Alert.alert("Error", "Could not post comment. Try again.");
                  }
                })();
              }}
            >
              <Text style={styles.postText}>Post</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

type SimpleCommentProps = {
  avatarUri: string;
  user: string;
  text: string;
  time: string;
  likes?: string;
  liked?: boolean;
  onToggleLike?: () => void;
  onPressMention?: (userName: string) => void;
};
function SimpleComment({ avatarUri, user, text, time, likes, liked, onToggleLike, onPressMention }: SimpleCommentProps) {
  return (
    <View style={styles.commentItem}>
      <Image source={{ uri: avatarUri }} style={styles.commentAvatar} />
      <View style={styles.commentBody}>
        <View style={styles.commentTop}>
          <Text style={styles.commentText}>
            <Text style={styles.bold}>{user} </Text>
            <Text style={styles.muted}>
              {renderMentionText(text, onPressMention, styles.mentionText, `thread-comment-${user}-${time}`)}
            </Text>
          </Text>
          <Pressable onPress={onToggleLike} hitSlop={8} disabled={!onToggleLike}>
            <Text style={[styles.likeIcon, liked ? styles.likeIconFilled : null]}>{liked ? "♥" : "♡"}</Text>
          </Pressable>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>{time}</Text>
          {likes ? <Text style={styles.metaText}>{likes} likes</Text> : null}
          <Text style={styles.metaBtn}>Reply</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" }, topNav: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 5, height: 56, paddingHorizontal: 16, backgroundColor: "rgba(255,255,255,0.9)", borderBottomWidth: 1, borderBottomColor: "rgba(191,199,212,0.35)", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  topLeft: { flexDirection: "row", alignItems: "center", gap: 12 }, topIcon: { fontSize: 22, color: "#0F172A" }, topTitle: { fontSize: 22, fontWeight: "700", color: "#0F172A" }, topSend: { padding: 6 }, topSendIcon: { fontSize: 18, color: "#0F172A" },
  main: { paddingTop: 56, paddingBottom: 120 }, captionSection: { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 16 }, rootAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: "rgba(191,199,212,0.35)" }, captionBody: { flex: 1 }, captionText: { fontSize: 14, lineHeight: 20 }, bold: { fontWeight: "700", color: "#1A1C1C" }, muted: { color: "#3F4752" }, timeSmall: { fontSize: 11, color: "rgba(63,71,82,0.6)", marginTop: 8, fontWeight: "500" },
  divider: { height: 1, backgroundColor: "rgba(191,199,212,0.35)", marginHorizontal: 16 }, commentsList: { paddingTop: 4 }, commentItem: { flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 12 }, commentAvatar: { width: 40, height: 40, borderRadius: 20 }, commentBody: { flex: 1, gap: 4 }, commentTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }, commentText: { flex: 1, fontSize: 14, lineHeight: 20 }, likeIcon: { fontSize: 16, color: "rgba(63,71,82,0.45)" }, likeIconFilled: { color: "#E11D48" }, metaRow: { flexDirection: "row", gap: 14, alignItems: "center", marginTop: 2 }, metaText: { fontSize: 11, color: "rgba(63,71,82,0.7)", fontWeight: "500" }, metaBtn: { fontSize: 11, color: "rgba(63,71,82,0.85)", fontWeight: "700" },
  inputDock: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: "rgba(255,255,255,0.92)", borderTopWidth: 1, borderTopColor: "rgba(191,199,212,0.35)" }, emojiBar: { height: 40, paddingHorizontal: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, emoji: { fontSize: 20 }, inputRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 10 }, inputAvatar: { width: 32, height: 32, borderRadius: 16 }, inputPill: { flex: 1, height: 40, borderRadius: 999, backgroundColor: "#F3F3F4", paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, input: { flex: 1, fontSize: 14, color: "#1A1C1C" }, postText: { fontSize: 14, color: "#0061A3", fontWeight: "700", marginLeft: 8 },
  mentionBox: { maxHeight: 180, borderBottomWidth: 1, borderColor: "rgba(191,199,212,0.35)", backgroundColor: "#FFFFFF" },
  mentionRow: { paddingHorizontal: 16, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#E2E8F0" },
  mentionName: { fontSize: 13, color: "#1A1C1C", fontWeight: "700" },
  mentionHandle: { fontSize: 12, color: "#64748B", marginTop: 2 },
  mentionLoading: { paddingHorizontal: 16, paddingVertical: 10, color: "#64748B", fontSize: 12, fontWeight: "600" },
  mentionText: { color: "#2563EB", fontWeight: "700" },
  moreBtn: { alignItems: "center", paddingVertical: 8 },
  moreText: { fontSize: 12, color: "#64748B", fontWeight: "700" },
});
