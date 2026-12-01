import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SvgXml } from "react-native-svg";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../../navigation/AuthContext";
import { useCommentsSheet } from "../hooks/useCommentsSheet";
import FeedPostCard from "../components/FeedPostCard";
import EditPostSheet from "../components/EditPostSheet";
import PostOptionsSheet from "../components/PostOptionsSheet";
import CommentsSheet from "../components/CommentsSheet";
import ShareSheet from "../components/ShareSheet";
import StoriesRail from "../components/StoriesRail";
import { useFeedData } from "../hooks/useFeedData";
import { postToSharePayload } from "../types/share.types";
import type { Post } from "../types/feed.types";
import { useEngagement } from "../../engagement/EngagementContext";
import { postCommentsIconXml, tintPostIcon } from "../../shared/icons/postIcons";
import { EmptyState, ErrorState, Skeleton } from "../../shared/components";
import type { FeedStackParamList } from "../../../navigation/types";
import { deletePost, parsePostContent, repostPost, updatePost } from "../services/feedService";
import { isCurrentUserPostAuthor } from "../utils/postOwnership";
import { confirmDestructive } from "../utils/confirmDestructive";
import { openReportPostFlow } from "../services/postReports";
import { deleteSavedPost, findSavedCollectionIdForPost, savePost } from "../services/savedPostService";
import { useUserSearch } from "../hooks/useUserSearch";
import { isBusinessAccountUser } from "../services/companyDetailsService";

const createIconXml = `<svg width="22" height="22" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 14H10V10H14V8H10V4H8V8H4V10H8V14V14M2 18C1.45 18 0.979167 17.8042 0.5875 17.4125C0.195833 17.0208 0 16.55 0 16V2C0 1.45 0.195833 0.979167 0.5875 0.5875C0.979167 0.195833 1.45 0 2 0H16C16.55 0 17.0208 0.195833 17.4125 0.5875C17.8042 0.979167 18 1.45 18 2V16C18 16.55 17.8042 17.0208 17.4125 17.4125C17.0208 17.8042 16.55 18 16 18H2V18M2 16H16V16V16V2V2V2H2V2V2V16V16V16V16M2 2V2V2V2V16V16V16V16V16V16V2V2V2V2" fill="#1D4ED8"/></svg>`;

const bellIconXml = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 19C9.45 19 8.97917 18.8042 8.5875 18.4125C8.19583 18.0208 8 17.55 8 17H12C12 17.55 11.8042 18.0208 11.4125 18.4125C11.0208 18.8042 10.55 19 10 19ZM3 16V14H5V8C5 6.61667 5.41667 5.37917 6.25 4.2875C7.08333 3.19583 8.16667 2.48333 9.5 2.15V1.5C9.5 1.08333 9.64583 0.729167 9.9375 0.4375C10.2292 0.145833 10.5833 0 11 0C11.4167 0 11.7708 0.145833 12.0625 0.4375C12.3542 0.729167 12.5 1.08333 12.5 1.5V2.15C13.8333 2.48333 14.9167 3.19583 15.75 4.2875C16.5833 5.37917 17 6.61667 17 8V14H19V16H3Z" fill="#1D4ED8"/></svg>`;

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const { user } = useAuth();
  const { stories, posts, refresh, loadMore, removePost, loading, loadingMore, hasMore, error } = useFeedData();
  const { getRecord, toggleLike } = useEngagement();
  const { findUserByUserName } = useUserSearch();
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [shareFromPost, setShareFromPost] = useState<Post | null>(null);
  const [menuPost, setMenuPost] = useState<Post | null>(null);
  const [editPostTarget, setEditPostTarget] = useState<Post | null>(null);
  const [commentBoost, setCommentBoost] = useState<Record<string, number>>({});
  const [isBusinessCommentTarget, setIsBusinessCommentTarget] = useState(false);
  const [savedMenuRowId, setSavedMenuRowId] = useState<number | null>(null);
  const {
    comments: sheetComments,
    loading: commentsLoading,
    error: commentsError,
    refresh: refreshComments,
    submitComment,
    toggleCommentLike,
  } = useCommentsSheet(commentsPostId);
  const visiblePosts = posts;
  const activeCommentsPost = commentsPostId ? posts.find((p) => p.id === commentsPostId) ?? null : null;
  const activeQueryTarget = activeCommentsPost && isBusinessCommentTarget
    ? {
        userName: activeCommentsPost.username.replace(/^@/, ""),
        displayName: activeCommentsPost.username,
      }
    : null;

  useEffect(() => {
    if (!activeCommentsPost?.authorUserId) {
      setIsBusinessCommentTarget(false);
      return;
    }
    let mounted = true;
    void (async () => {
      const business = await isBusinessAccountUser(activeCommentsPost.authorUserId);
      if (mounted) setIsBusinessCommentTarget(business);
    })();
    return () => {
      mounted = false;
    };
  }, [activeCommentsPost?.authorUserId]);

  useEffect(() => {
    if (!menuPost) {
      setSavedMenuRowId(null);
      return;
    }
    let mounted = true;
    void findSavedCollectionIdForPost(Number(menuPost.id)).then((id) => {
      if (mounted) setSavedMenuRowId(id);
    });
    return () => {
      mounted = false;
    };
  }, [menuPost]);

  const requestDeletePost = (post: Post) => {
    confirmDestructive("Delete this post?", "This cannot be undone.", async () => {
      try {
        await deletePost(post.id);
        removePost(post.id);
      } catch {
        if (typeof window !== "undefined" && typeof window.alert === "function") {
          window.alert("Couldn't delete post.");
        } else {
          Alert.alert("Error", "Couldn't delete post.");
        }
      }
    });
  };

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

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

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.navigate("CreateHome")} hitSlop={10} accessibilityRole="button" accessibilityLabel="Create">
          <SvgXml xml={createIconXml} width={22} height={22} />
        </Pressable>
        <Text style={styles.brand}>Sigma</Text>
        <View style={styles.topRightIcons}>
          <Pressable onPress={() => navigation.navigate("Notifications")}>
            <SvgXml xml={bellIconXml} width={18} height={18} />
          </Pressable>
          <Pressable onPress={() => navigation.navigate("Inbox")}>
            <SvgXml xml={tintPostIcon(postCommentsIconXml, "#1D4ED8")} width={18} height={18} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={!loading && !error ? visiblePosts : []}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        onEndReached={() => {
          if (hasMore && !loadingMore) void loadMore();
        }}
        onEndReachedThreshold={0.35}
        ListHeaderComponent={
          <>
            <StoriesRail
              stories={stories}
              onAddYourStory={() => navigation.navigate("CreateCapture", { intent: "story" })}
              onViewYourStory={(s) => navigation.navigate("StoryViewer", { storyId: s.id })}
              onPressStory={(s) => navigation.navigate("StoryViewer", { storyId: s.id })}
            />
            {loading ? <Skeleton variant="post" count={3} /> : null}
            {error ? <ErrorState message={error} onRetry={() => void refresh()} /> : null}
            {!loading && !error && posts.length === 0 ? (
              <EmptyState
                icon="✨"
                title="Start connecting with creators"
                description="Your feed will diversify as you connect with people."
              />
            ) : null}
          </>
        }
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: post }) => (
          <View style={styles.feedItem}>
            <FeedPostCard
              post={post}
              liked={getRecord("post", post.id).liked}
              likesCount={post.likesCount ?? getRecord("post", post.id).likesCount}
              commentsCount={(post.commentCount ?? 0) + (commentBoost[post.id] ?? 0)}
              onOpenDetails={() => navigation.navigate("PostDetails", { postId: post.id })}
              onOpenMenu={() => setMenuPost(post)}
              onToggleLike={() => toggleLike("post", post.id)}
              onOpenComments={() => setCommentsPostId(post.id)}
              onOpenShare={() => setShareFromPost(post)}
              onRepost={() => {
                void (async () => {
                  try {
                    await repostPost(post.id);
                    await refresh();
                    Alert.alert("Reposted", "Post shared to your feed.");
                  } catch {
                    Alert.alert("Error", "Could not repost right now.");
                  }
                })();
              }}
              onPressMention={openTaggedUserProfile}
            />
          </View>
        )}
        ListFooterComponent={
          !loading && !error && posts.length > 0 ? (
            <View style={styles.footerFeed}>
              {loadingMore ? <ActivityIndicator color="#94A3B8" /> : null}
              {!hasMore ? <Text style={styles.caughtUp}>You're all caught up</Text> : null}
            </View>
          ) : null
        }
      />

      <CommentsSheet
        visible={!!commentsPostId}
        onClose={() => setCommentsPostId(null)}
        draftPostId={commentsPostId}
        comments={sheetComments}
        loading={commentsLoading}
        error={commentsError}
        onRetry={() => void refreshComments()}
        onAddComment={(text) => {
          if (!commentsPostId) return;
          void (async () => {
            try {
              await submitComment(text);
              setCommentBoost((prev) => ({
                ...prev,
                [commentsPostId]: (prev[commentsPostId] ?? 0) + 1,
              }));
            } catch {
              Alert.alert("Error", "Could not post comment. Try again.");
            }
          })();
        }}
        onToggleCommentLike={(id) => void toggleCommentLike(id)}
        queryTarget={activeQueryTarget}
      />
      <ShareSheet
        visible={!!shareFromPost}
        sharePayload={shareFromPost ? postToSharePayload(shareFromPost) : null}
        onClose={() => setShareFromPost(null)}
      />
      <PostOptionsSheet
        visible={!!menuPost}
        onClose={() => setMenuPost(null)}
        isOwnContent={menuPost ? isCurrentUserPostAuthor(user, menuPost) : false}
        contentLabel="post"
        onEdit={
          menuPost && isCurrentUserPostAuthor(user, menuPost)
            ? () => setEditPostTarget(menuPost)
            : undefined
        }
        onDelete={
          menuPost && isCurrentUserPostAuthor(user, menuPost) ? () => requestDeletePost(menuPost) : undefined
        }
        onReport={() => {
          if (menuPost) openReportPostFlow(menuPost.id, () => setMenuPost(null));
        }}
        onSave={() => {
          if (menuPost) {
            void (async () => {
              try {
                await savePost(Number(menuPost.id));
                const row = await findSavedCollectionIdForPost(Number(menuPost.id));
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
          menuPost && savedMenuRowId != null
            ? () => {
                void (async () => {
                  try {
                    await deleteSavedPost(savedMenuRowId);
                    setSavedMenuRowId(null);
                    setMenuPost(null);
                    Alert.alert("Removed", "Post removed from saved.");
                  } catch {
                    Alert.alert("Error", "Could not remove from saved.");
                  }
                })();
              }
            : undefined
        }
        onInsights={
          menuPost && isCurrentUserPostAuthor(user, menuPost)
            ? () => navigation.navigate("PostAnalytics", { postId: menuPost.id })
            : undefined
        }
      />
      <EditPostSheet
        visible={!!editPostTarget}
        onClose={() => setEditPostTarget(null)}
        initialContent={editPostTarget ? parsePostContent(editPostTarget.caption).text : ""}
        initialLocation={editPostTarget?.location || ""}
        initialHashtags={editPostTarget?.hashtags ?? ""}
        onSave={async ({ content, location, hashtags }) => {
          if (!editPostTarget) return;
          await updatePost(editPostTarget.id, { content, location, hashtags });
          await refresh();
          Alert.alert("Updated", "Your post was updated.");
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  topBar: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
  },
  topIcon: {
    fontSize: 20,
    color: "#1D4ED8",
  },
  brand: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -1,
    color: "#0F172A",
  },
  topRightIcons: {
    flexDirection: "row",
    gap: 14,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  feedItem: {
    marginTop: 4,
    marginBottom: 12,
  },
  footerFeed: {
    paddingVertical: 16,
    alignItems: "center",
    gap: 8,
  },
  loadMoreBtn: { alignItems: "center", gap: 4, paddingVertical: 8 },
  loadMoreText: { fontSize: 13, color: "#64748B", fontWeight: "700" },
  caughtUp: { textAlign: "center", color: "#94A3B8", fontSize: 13, paddingVertical: 8 },
});
