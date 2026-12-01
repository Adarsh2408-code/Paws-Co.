import { VideoView, useVideoPlayer } from "expo-video";
import { Alert, Animated, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Platform, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SvgXml } from "react-native-svg";
import { useEffect, useRef, useState, useCallback } from "react";
import { useEngagement } from "../../engagement/EngagementContext";
import { useAuth } from "../../../navigation/AuthContext";
import CommentsSheet from "../components/CommentsSheet";
import EditPostSheet from "../components/EditPostSheet";
import PostOptionsSheet from "../components/PostOptionsSheet";
import ShareSheet from "../components/ShareSheet";
import { usePostDetails } from "../hooks/usePostDetails";
import { useCommentsSheet } from "../hooks/useCommentsSheet";
import { postCommentsIconXml, postDetailsIconXml, postLikeIconXml, postRepostIconXml, postShareIconXml, tintPostIcon, postChevronLeftIconXml } from "../../shared/icons/postIcons";
import type { FeedStackParamList } from "../../../navigation/types";
import { postToSharePayload } from "../types/share.types";
import type { RouteProp } from "@react-navigation/native";
import { deletePost, parsePostContent, recordPostView, repostPost, updatePost } from "../services/feedService";
import { isCurrentUserPostAuthor } from "../utils/postOwnership";
import { confirmDestructive } from "../utils/confirmDestructive";
import { openReportPostFlow } from "../services/postReports";
import { deleteSavedPost, findSavedCollectionIdForPost, savePost } from "../services/savedPostService";
import { useUserSearch, type UserProfile } from "../hooks/useUserSearch";
import { applyMentionToText, getActiveMentionAtCursor, type MentionRange } from "../utils/commentMentions";
import { renderMentionText } from "../utils/renderMentionText";
import { isBusinessAccountUser } from "../services/companyDetailsService";

function PostDetailsVideo({ uri, style }: { uri: string; style: any }) {
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });

  useEffect(() => {
    player.play();
  }, [player]);

  return <VideoView player={player} style={style} contentFit="cover" nativeControls />;
}

export default function PostDetailsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const route = useRoute<RouteProp<FeedStackParamList, "PostDetails">>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const postId = route.params.postId;
  const { post, loading } = usePostDetails(postId);
  const { getRecord, toggleLike } = useEngagement();
  const engagement = getRecord("post", postId);
  const {
    comments: apiComments,
    loading: apiCommentsLoading,
    submitting: apiCommentsSubmitting,
    error: apiCommentsError,
    refresh: refreshApiComments,
    submitComment,
    toggleCommentLike,
  } = useCommentsSheet(post ? postId : null);

  const [commentsVisible, setCommentsVisible] = useState(false);
  const [shareVisible, setShareVisible] = useState(false);
  const [postMenuVisible, setPostMenuVisible] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentSelection, setCommentSelection] = useState({ start: 0, end: 0 });
  const [activeMention, setActiveMention] = useState<MentionRange | null>(null);
  const [isBusinessAuthor, setIsBusinessAuthor] = useState(false);
  const [savedMenuRowId, setSavedMenuRowId] = useState<number | null>(null);
  const {
    users: mentionUsers,
    query: mentionQuery,
    setQuery: setMentionQuery,
    loading: mentionLoading,
    findUserByUserName,
  } = useUserSearch({ seedOnEmptyQuery: true });
  const likeScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(likeScale, { toValue: 1.2, useNativeDriver: true, speed: 28, bounciness: 9 }),
      Animated.spring(likeScale, { toValue: 1, useNativeDriver: true, speed: 24, bounciness: 7 }),
    ]).start();
  }, [engagement.liked, likeScale]);

  useEffect(() => {
    const mention = getActiveMentionAtCursor(commentDraft, commentSelection.start);
    setActiveMention(mention);
    setMentionQuery(mention?.query ?? "");
  }, [commentDraft, commentSelection.start, setMentionQuery]);

  useEffect(() => {
    if (!post?.authorUserId) {
      setIsBusinessAuthor(false);
      return;
    }
    let mounted = true;
    void (async () => {
      const business = await isBusinessAccountUser(post.authorUserId);
      if (mounted) setIsBusinessAuthor(business);
    })();
    return () => {
      mounted = false;
    };
  }, [post?.authorUserId]);

  useEffect(() => {
    if (!post || !user) return;
    const uid = (user as { id?: string }).id ? String((user as { id?: string }).id) : "";
    if (!uid || post.authorUserId === uid) return;
    void recordPostView(post.id);
  }, [post?.id, post?.authorUserId, user]);

  useEffect(() => {
    if (!post) {
      setSavedMenuRowId(null);
      return;
    }
    let mounted = true;
    void findSavedCollectionIdForPost(Number(post.id)).then((id) => {
      if (mounted) setSavedMenuRowId(id);
    });
    return () => {
      mounted = false;
    };
  }, [post?.id]);

  const requestDeleteCurrentPost = useCallback(() => {
    if (!post) return;
    confirmDestructive("Delete this post?", "This cannot be undone.", async () => {
      try {
        await deletePost(post.id);
        navigation.goBack();
      } catch {
        if (typeof window !== "undefined" && typeof window.alert === "function") {
          window.alert("Couldn't delete post.");
        } else {
          Alert.alert("Error", "Couldn't delete post.");
        }
      }
    });
  }, [navigation, post]);

  const handlePostComment = useCallback(() => {
    if (apiCommentsSubmitting) return;
    const text = commentDraft.trim();
    if (!text) return;
    void (async () => {
      try {
        await submitComment(text);
        setCommentDraft("");
      } catch {
        Alert.alert("Error", "Could not post comment. Try again.");
      }
    })();
  }, [apiCommentsSubmitting, commentDraft, submitComment]);

  const mentionCandidates = mentionQuery.trim() ? mentionUsers.slice(0, 8) : mentionUsers;
  const showMentionSuggestions = !!activeMention && (mentionLoading || mentionCandidates.length > 0);

  const onPickMention = (u: UserProfile) => {
    if (!activeMention) return;
    const next = applyMentionToText(commentDraft, activeMention, u.userName);
    setCommentDraft(next.text);
    setCommentSelection({ start: next.cursor, end: next.cursor });
    setActiveMention(null);
    setMentionQuery("");
  };

  const openTaggedUserProfile = useCallback(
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

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#0061A3" size="large" />
      </View>
    );
  }

  const displayCommentCount = apiCommentsLoading ? (post?.commentCount ?? 0) : apiComments.length;

  if (!post) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Post not found</Text>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }
  const canRepost = post.feedKind !== "reel";
  const displayLikesCount = engagement.likesCount ?? post.likesCount ?? 0;
  const displaySharesCount = post.sharesCount ?? 0;
  const displayRepostsCount = post.repostsCount ?? 0;
  const primaryMedia =
    post.mediaItems && post.mediaItems.length > 0
      ? post.mediaItems[0]
      : post.image && post.mediaType
        ? { url: post.image, mediaType: post.mediaType }
        : null;
  const mainMediaStyle = [
    styles.mainMedia,
    post.imageRatio === "fourByFive"
      ? styles.mainMediaFourByFive
      : post.imageRatio === "sixteenByNine"
        ? styles.mainMediaSixteenByNine
        : post.imageRatio === "nineBySixteen"
          ? styles.mainMediaNineBySixteen
          : null,
  ];
  const businessQueryTarget = isBusinessAuthor
    ? {
        userName: post.username.replace(/^@/, ""),
        displayName: post.username,
      }
    : null;

  return (
    <View style={styles.root}>
      {/* Premium Header */}
      <View style={[styles.topBar, { paddingTop: insets.top }]}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.topBack}>
          <SvgXml xml={tintPostIcon(postChevronLeftIconXml, "#1A1C1C")} width={24} height={24} />
          <Text style={styles.topBackText}>Post</Text>
        </Pressable>
        <Text style={styles.topTitle}>Details</Text>
        <View style={styles.topRight}>
          <Pressable onPress={() => setShareVisible(true)} hitSlop={12}>
            <SvgXml xml={tintPostIcon(postShareIconXml, "#1A1C1C")} width={20} height={20} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.main}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileHeader}>
          <View style={styles.profileLeft}>
            <Image source={{ uri: post.avatar }} style={styles.avatarLarge} />
            <View>
              <Text style={styles.username}>{post.username}</Text>
              {post.location ? <Text style={styles.location}>{post.location}</Text> : null}
            </View>
          </View>
          <Pressable style={styles.followChip}>
            <Text style={styles.followChipText}>Connect</Text>
          </Pressable>
        </View>

        {primaryMedia ? (
          primaryMedia.mediaType === "video" ? (
            <PostDetailsVideo uri={primaryMedia.url} style={mainMediaStyle} />
          ) : (
            <Image source={{ uri: primaryMedia.url }} style={mainMediaStyle} resizeMode="cover" />
          )
        ) : (
          <View style={[styles.mainMedia, styles.textMedia]}>
            <Text style={styles.textMediaTitle}>Text Post</Text>
          </View>
        )}

        <View style={styles.interactionRow}>
          <View style={styles.interactionLeft}>
            <Pressable style={styles.actionWithCount} onPress={() => toggleLike("post", postId)}>
              <Animated.View style={{ transform: [{ scale: likeScale }] }}>
                <SvgXml xml={tintPostIcon(postLikeIconXml, engagement.liked ? "#E11D48" : "#1A1C1C")} width={24} height={24} />
              </Animated.View>
              <Text style={styles.actionCountText}>{displayLikesCount.toLocaleString()}</Text>
            </Pressable>
            <Pressable style={styles.actionWithCount} onPress={() => setCommentsVisible(true)}>
              <SvgXml xml={tintPostIcon(postCommentsIconXml, "#1A1C1C")} width={24} height={24} />
              <Text style={styles.actionCountText}>{displayCommentCount.toLocaleString()}</Text>
            </Pressable>
            <Pressable style={styles.actionWithCount} onPress={() => setShareVisible(true)}>
              <SvgXml xml={tintPostIcon(postShareIconXml, "#1A1C1C")} width={24} height={24} />
              <Text style={styles.actionCountText}>{displaySharesCount.toLocaleString()}</Text>
            </Pressable>
            {canRepost ? (
              <Pressable
                style={styles.actionWithCount}
                onPress={() => {
                  void (async () => {
                    try {
                      await repostPost(post.id);
                      Alert.alert("Reposted", "Post shared to your profile.");
                    } catch {
                      Alert.alert("Error", "Could not repost right now.");
                    }
                  })();
                }}
              >
                <SvgXml xml={tintPostIcon(postRepostIconXml, "#1A1C1C")} width={24} height={24} />
                <Text style={styles.actionCountText}>{displayRepostsCount.toLocaleString()}</Text>
              </Pressable>
            ) : null}
          </View>
          <Pressable hitSlop={10} onPress={() => setPostMenuVisible(true)}>
            <SvgXml xml={tintPostIcon(postDetailsIconXml, "#1A1C1C")} width={18} height={18} />
          </Pressable>
        </View>

        <View style={styles.contentSection}>
          <Text style={styles.caption}>
            <Text style={styles.captionUser}>{post.username} </Text>
            {renderMentionText(post.caption, openTaggedUserProfile, styles.mentionText, `details-caption-${post.id}`)}
          </Text>
          {post.location ? (
            <Text style={styles.inlineLocation}>📍 {post.location}</Text>
          ) : null}
          <Text style={styles.timeStamp}>{post.timeLabel}</Text>
        </View>

        <View style={styles.commentsSection}>
          <View style={styles.commentsHeader}>
            <Text style={styles.commentsTitle}>Comments ({displayCommentCount})</Text>
            <Pressable onPress={() => setCommentsVisible(true)}>
              <Text style={styles.viewAll}>View all</Text>
            </Pressable>
          </View>

          {apiCommentsLoading ? (
            <Text style={styles.emptyComments}>Loading comments…</Text>
          ) : apiCommentsError ? (
            <Text style={styles.emptyComments}>{apiCommentsError}</Text>
          ) : apiComments.length === 0 ? (
            <Text style={styles.emptyComments}>No comments yet. Be the first!</Text>
          ) : (
            apiComments.slice(0, 3).map((comment) => (
              <View key={comment.id} style={styles.comment}>
                <Image source={{ uri: `https://ui-avatars.com/api/?name=${comment.user}&background=random` }} style={styles.commentAvatar} />
                <View style={styles.commentBody}>
                  <Text style={styles.commentUser}>{comment.user}</Text>
                  <Text style={styles.commentText}>
                    {renderMentionText(comment.text, openTaggedUserProfile, styles.mentionText, `details-comment-${comment.id}`)}
                  </Text>
                  <Text style={styles.commentInlineLikes}>
                    {(() => {
                      const likeCount = comment.likesCount ?? (Number(comment.likes) || 0);
                      return likeCount > 0 ? `${likeCount} likes` : "";
                    })()}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Floating Comment Bar */}
      <View style={[styles.commentBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {showMentionSuggestions ? (
          <View style={styles.mentionBox}>
            {mentionLoading ? (
              <Text style={styles.mentionLoading}>Finding users...</Text>
            ) : (
              mentionCandidates.map((u) => (
                <Pressable key={`post-mention-${u.id}`} style={styles.mentionRow} onPress={() => onPickMention(u)}>
                  <Text style={styles.mentionName}>{u.fullName || u.userName}</Text>
                  <Text style={styles.mentionHandle}>@{u.userName}</Text>
                </Pressable>
              ))
            )}
          </View>
        ) : null}
        <View style={styles.inputWrap}>
          <TextInput
            placeholder="Add a comment..."
            placeholderTextColor="#94A3B8"
            style={styles.commentInput}
            value={commentDraft}
            onChangeText={setCommentDraft}
            onSelectionChange={(event) => setCommentSelection(event.nativeEvent.selection)}
            selection={commentSelection}
            multiline
          />
          <Pressable onPress={handlePostComment} disabled={!commentDraft.trim() || apiCommentsSubmitting}>
            <Text style={[styles.postBtn, (!commentDraft.trim() || apiCommentsSubmitting) && styles.postBtnDisabled]}>
              {apiCommentsSubmitting ? "Posting..." : "Post"}
            </Text>
          </Pressable>
        </View>
      </View>

      <CommentsSheet
        visible={commentsVisible}
        onClose={() => setCommentsVisible(false)}
        draftPostId={post ? postId : null}
        comments={apiComments}
        loading={apiCommentsLoading}
        error={apiCommentsError}
        onRetry={() => void refreshApiComments()}
        onAddComment={(text) => {
          void (async () => {
            try {
              await submitComment(text);
            } catch {
              Alert.alert("Error", "Could not post comment. Try again.");
            }
          })();
        }}
        onToggleCommentLike={(id) => void toggleCommentLike(id)}
        queryTarget={businessQueryTarget}
      />
      <ShareSheet
        visible={shareVisible}
        sharePayload={shareVisible && post ? postToSharePayload(post) : null}
        onClose={() => setShareVisible(false)}
      />
      <PostOptionsSheet
        visible={postMenuVisible}
        onClose={() => setPostMenuVisible(false)}
        isOwnContent={isCurrentUserPostAuthor(user, post)}
        contentLabel={post.feedKind === "reel" ? "reel" : "post"}
        onEdit={isCurrentUserPostAuthor(user, post) ? () => setEditVisible(true) : undefined}
        onDelete={isCurrentUserPostAuthor(user, post) ? requestDeleteCurrentPost : undefined}
        onReport={() => {
          if (post) openReportPostFlow(post.id, () => setPostMenuVisible(false));
        }}
        onSave={() => {
          if (post) {
            void (async () => {
              try {
                await savePost(Number(post.id));
                const row = await findSavedCollectionIdForPost(Number(post.id));
                setSavedMenuRowId(row);
                Alert.alert("Saved", "Added to your saved collection.");
              } catch (err) {
                Alert.alert("Error", "Could not save post right now.");
              }
            })();
          }
        }}
        savedCollectionId={savedMenuRowId}
        onUnsave={
          post && savedMenuRowId != null
            ? () => {
                void (async () => {
                  try {
                    await deleteSavedPost(savedMenuRowId);
                    setSavedMenuRowId(null);
                    setPostMenuVisible(false);
                    Alert.alert("Removed", "Post removed from saved.");
                  } catch {
                    Alert.alert("Error", "Could not remove from saved.");
                  }
                })();
              }
            : undefined
        }
        onInsights={
          post && isCurrentUserPostAuthor(user, post)
            ? () => navigation.navigate("PostAnalytics", { postId: post.id })
            : undefined
        }
      />
      <EditPostSheet
        visible={editVisible}
        onClose={() => setEditVisible(false)}
        initialContent={post ? parsePostContent(post.caption).text : ""}
        initialLocation={post?.location || ""}
        initialHashtags={post?.hashtags ?? ""}
        onSave={async ({ content, location, hashtags }) => {
          if (!post) return;
          await updatePost(post.id, { content, location, hashtags });
          setEditVisible(false);
          navigation.replace("PostDetails", { postId: post.id });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  rootWeb: { maxWidth: 600, alignSelf: "center", width: "100%", elevation: 2 },
  topBar: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: "rgba(255,255,255,0.9)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    zIndex: 10,
  },
  topBack: { flexDirection: "row", alignItems: "center", gap: 4, minWidth: 60 },
  topBackText: { fontSize: 16, fontWeight: "600", color: "#1A1C1C" },
  topTitle: { fontSize: 17, fontWeight: "800", color: "#1A1C1C", textAlign: "center", flex: 1 },
  topRight: { minWidth: 60, alignItems: "flex-end" },
  scroll: { flex: 1 },
  main: { paddingBottom: 100 },
  profileHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  profileLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatarLarge: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#F1F5F9" },
  username: { fontSize: 15, fontWeight: "700", color: "#1A1C1C" },
  location: { fontSize: 12, color: "#64748B", marginTop: 1 },
  followChip: { backgroundColor: "#F1F5F9", borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8 },
  followChipText: { fontSize: 13, color: "#1A1C1C", fontWeight: "700" },
  mainMedia: { width: "100%", aspectRatio: 1, backgroundColor: "#F8FAFC" },
  mainMediaFourByFive: { aspectRatio: 4 / 5 },
  mainMediaSixteenByNine: { aspectRatio: 16 / 9 },
  mainMediaNineBySixteen: { aspectRatio: 9 / 16 },
  textMedia: { alignItems: "center", justifyContent: "center" },
  textMediaTitle: { fontSize: 18, fontWeight: "800", color: "#334155" },
  interactionRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  interactionLeft: { flexDirection: "row", gap: 18 },
  actionWithCount: { flexDirection: "row", alignItems: "center", gap: 4 },
  actionCountText: { fontSize: 13, color: "#1A1C1C", fontWeight: "700" },
  contentSection: { paddingHorizontal: 16, gap: 8, paddingBottom: 16 },
  caption: { fontSize: 15, color: "#334155", lineHeight: 22 },
  captionUser: { fontWeight: "700", color: "#0F172A" },
  mentionText: { color: "#2563EB", fontWeight: "700" },
  inlineLocation: { marginTop: 4, fontSize: 13, color: "#334155", fontWeight: "600" },
  timeStamp: { fontSize: 12, color: "#94A3B8", marginTop: 4, textTransform: "uppercase", letterSpacing: 0.5 },
  commentsSection: { borderTopWidth: 1, borderTopColor: "#F1F5F9", padding: 16, gap: 16 },
  commentsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  commentsTitle: { fontSize: 16, fontWeight: "800", color: "#1A1C1C" },
  viewAll: { fontSize: 13, color: "#2563EB", fontWeight: "700" },
  emptyComments: { fontSize: 14, color: "#94A3B8", fontStyle: "italic", textAlign: "center", paddingVertical: 10 },
  comment: { flexDirection: "row", gap: 12 },
  commentAvatar: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#F1F5F9" },
  commentBody: { flex: 1, gap: 2, backgroundColor: "#F8FAFC", padding: 10, borderRadius: 14 },
  commentUser: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  commentText: { fontSize: 14, color: "#334155", lineHeight: 20 },
  commentInlineLikes: { fontSize: 11, color: "#94A3B8", fontWeight: "600", marginTop: 2 },
  commentBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 20,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  mentionBox: {
    maxHeight: 180,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    marginBottom: 8,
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
  commentInput: { flex: 1, fontSize: 14, color: "#1A1C1C", maxHeight: 80 },
  postBtn: { color: "#2563EB", fontWeight: "800", fontSize: 14 },
  postBtnDisabled: { color: "#94A3B8" },
  errorText: { color: "#64748B", fontSize: 16, marginBottom: 16 },
  backBtn: { backgroundColor: "#0F172A", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 },
  backBtnText: { color: "#FFFFFF", fontWeight: "700" },
});
