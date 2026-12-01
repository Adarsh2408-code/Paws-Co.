import { useRef, useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  Platform,
  useWindowDimensions,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { SvgXml } from "react-native-svg";
import { VideoView, useVideoPlayer } from "expo-video";
import * as ImagePicker from "expo-image-picker";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";

import { useEngagement } from "../../engagement/EngagementContext";
import CommentsSheet from "../../feed/components/CommentsSheet";
import { useCommentsSheet } from "../../feed/hooks/useCommentsSheet";
import ShareSheet from "../../feed/components/ShareSheet";
import PostOptionsSheet from "../../feed/components/PostOptionsSheet";
import { useAuth } from "../../../navigation/AuthContext";
import { postDetailsIconXml, tintPostIcon, postPlusIconXml } from "../../shared/icons/postIcons";
import { ScreenLoader } from "../../shared/components";
import ReelOverlay from "../components/ReelOverlay";
import { useReelsData } from "../hooks/useReelsData";
import { deletePost, publishPost, repostPost } from "../../feed/services/feedService";
import { isCurrentUserReelAuthor } from "../../feed/utils/postOwnership";
import { confirmDestructive } from "../../feed/utils/confirmDestructive";
import { openReportPostFlow } from "../../feed/services/postReports";
import { deleteSavedPost, findSavedCollectionIdForPost, savePost } from "../../feed/services/savedPostService";
import { reelToSharePayload } from "../../feed/types/share.types";
import { buildShareChatMessages } from "../../feed/utils/buildShareChatMessages";
import type { ReelItem } from "../types/reels.types";
import type { MainTabParamList } from "../../../navigation/types";

const REEL_VIEWABILITY_CONFIG = {
  itemVisiblePercentThreshold: 65,
};

function ReelVideo({
  uri,
  isActive,
  muted,
}: {
  uri: string;
  isActive: boolean;
  muted: boolean;
}) {
  const [hasError, setHasError] = useState(false);
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.loop = true;
    instance.muted = muted;
  });

  useEffect(() => {
    setHasError(false);
  }, [uri]);

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  useEffect(() => {
    if (isActive) {
      player.play();
    } else {
      player.pause();
    }
  }, [isActive, player]);

  useEffect(() => {
    const subscription = player.addListener("statusChange", (event) => {
      if (event.status === "error") {
        setHasError(true);
      }
    });
    return () => subscription.remove();
  }, [player]);

  if (hasError) {
    return (
      <View style={[styles.mediaFill, styles.videoErrorFallback]}>
        <Text style={styles.videoErrorText}>Unable to load reel</Text>
      </View>
    );
  }

  return <VideoView player={player} style={styles.mediaFill} contentFit="cover" nativeControls={false} />;
}

export default function ReelsScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const { user } = useAuth();
  const { items, refreshing, refresh, removeReel } = useReelsData();
  const { height: windowHeight } = useWindowDimensions();
  const { getRecord, toggleLike } = useEngagement();

  const [commentsVisible, setCommentsVisible] = useState(false);
  const [reelCommentBoost, setReelCommentBoost] = useState<Record<string, number>>({});
  const [shareVisible, setShareVisible] = useState(false);
  const [shareFromReel, setShareFromReel] = useState<ReelItem | null>(null);
  const [menuReel, setMenuReel] = useState<ReelItem | null>(null);
  const [menuReelSavedId, setMenuReelSavedId] = useState<number | null>(null);
  const [muted, setMuted] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  // Upload state
  const [isUploading, setIsUploading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadVideoUri, setUploadVideoUri] = useState<string | null>(null);
  const [uploadCaption, setUploadCaption] = useState("");

  useEffect(() => {
    if (!menuReel) {
      setMenuReelSavedId(null);
      return;
    }
    let mounted = true;
    void findSavedCollectionIdForPost(Number(menuReel.id)).then((id) => {
      if (mounted) setMenuReelSavedId(id);
    });
    return () => {
      mounted = false;
    };
  }, [menuReel]);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => {
    const first = viewableItems[0];
    if (first?.index != null) {
      setActiveIndex(first.index);
    }
  });

  const handlePickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled && result.assets?.[0]) {
      setUploadVideoUri(result.assets[0].uri);
      setShowUploadModal(true);
    }
  };

  const requestDeleteReel = (r: ReelItem) => {
    confirmDestructive("Delete this reel?", "This cannot be undone.", async () => {
      try {
        await deletePost(r.id);
        removeReel(r.id);
      } catch {
        if (typeof window !== "undefined" && typeof window.alert === "function") {
          window.alert("Couldn't delete reel.");
        } else {
          Alert.alert("Error", "Couldn't delete reel.");
        }
      }
    });
  };

  const handleUpload = async () => {
    if (!uploadVideoUri) return;
    setIsUploading(true);
    try {
      await publishPost({
        feedKind: "reel",
        mediaType: "video",
        mediaUri: uploadVideoUri,
        caption: uploadCaption,
      });
      Alert.alert("Success", "Your reel has been shared!");
      setShowUploadModal(false);
      setUploadCaption("");
      setUploadVideoUri(null);
      refresh();
    } catch (err) {
      Alert.alert("Error", "Failed to upload reel. Please try again.");
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  const reel = items[activeIndex];
  const commentsSheetPostId = commentsVisible && reel?.id ? reel.id : null;
  const {
    comments: reelSheetComments,
    loading: reelCommentsLoading,
    error: reelCommentsError,
    refresh: refreshReelComments,
    submitComment: submitReelComment,
    toggleCommentLike,
  } = useCommentsSheet(commentsSheetPostId);
  const fallbackPageHeight = Math.max(320, windowHeight);
  const pageHeight = viewportHeight ?? fallbackPageHeight;

  if (!items.length && !refreshing) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🎬</Text>
          <Text style={styles.emptyTitle}>No reels yet</Text>
          <Text style={styles.emptySub}>Shared moments from the community will appear here.</Text>
          <Pressable style={styles.createBtn} onPress={handlePickVideo}>
            <Text style={styles.createBtnText}>Create Reel</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (refreshing && !items.length) {
    return <ScreenLoader label="Loading reels..." />;
  }

  const currentIndex = Math.min(activeIndex, items.length - 1);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View
        style={styles.viewport}
        onLayout={(event) => {
          const nextHeight = Math.round(event.nativeEvent.layout.height);
          if (nextHeight > 0) {
            setViewportHeight((prev) => (prev === nextHeight ? prev : nextHeight));
          }
        }}
      >
        <FlatList
          style={styles.list}
          data={items}
          keyExtractor={(item) => item.id}
          onRefresh={refresh}
          refreshing={refreshing}
          renderItem={({ item, index }) => {
            const isActive = index === currentIndex;
            const itemEngagement = getRecord("reel", item.id);
            const commentTotal = (item.commentCount ?? 0) + (reelCommentBoost[item.id] ?? 0);
            return (
              <View style={[styles.bg, { height: pageHeight }]}>
                <ReelVideo uri={item.media} isActive={isActive} muted={muted} />
                <LinearGradient
                  colors={["rgba(0,0,0,0.4)", "transparent", "rgba(0,0,0,0.65)"]}
                  locations={[0, 0.4, 1]}
                  style={styles.overlay}
                />
                <ReelOverlay
                  reel={item}
                  liked={itemEngagement.liked}
                  likesCount={item.likesCount ?? itemEngagement.likesCount}
                  commentsCount={commentTotal}
                  sharesCount={item.sharesCount ?? Number(item.shares || 0)}
                  repostsCount={item.repostsCount ?? 0}
                  onToggleLike={() => toggleLike("reel", item.id)}
                  onOpenComments={() => setCommentsVisible(true)}
                  onOpenShare={() => {
                    setShareFromReel(item);
                    setShareVisible(true);
                  }}
                  onRepost={() => {
                    void (async () => {
                      try {
                        await repostPost(item.id);
                        Alert.alert("Reposted", "Reel shared to your profile.");
                        refresh();
                      } catch {
                        Alert.alert("Error", "Could not repost right now.");
                      }
                    })();
                  }}
                  onOpenMenu={() => setMenuReel(item)}
                />
              </View>
            );
          }}
          pagingEnabled
          snapToInterval={pageHeight}
          decelerationRate="fast"
          disableIntervalMomentum
          bounces={false}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          maxToRenderPerBatch={2}
          getItemLayout={(_data, index) => ({
            length: pageHeight,
            offset: pageHeight * index,
            index,
          })}
          onViewableItemsChanged={onViewableItemsChanged.current}
          viewabilityConfig={REEL_VIEWABILITY_CONFIG}
          initialNumToRender={1}
          windowSize={3}
        />
      </View>

      <View style={styles.topBar}>
        <Text style={styles.brand}>Sigma</Text>
        <View style={styles.topActions}>
          <Pressable style={styles.cameraBtn} onPress={handlePickVideo}>
            <SvgXml xml={tintPostIcon(postPlusIconXml, "#FFFFFF")} width={20} height={20} />
          </Pressable>
          <Pressable onPress={() => setMuted((prev) => !prev)}>
            <Text style={styles.mute}>{muted ? "🔇" : "🔊"}</Text>
          </Pressable>
        </View>
      </View>

      <CommentsSheet
        visible={commentsVisible}
        onClose={() => setCommentsVisible(false)}
        draftPostId={commentsSheetPostId}
        comments={reelSheetComments}
        loading={reelCommentsLoading}
        error={reelCommentsError}
        onRetry={() => void refreshReelComments()}
        onAddComment={(text) => {
          if (!reel?.id) return;
          void (async () => {
            try {
              await submitReelComment(text);
              setReelCommentBoost((prev) => ({
                ...prev,
                [reel.id]: (prev[reel.id] ?? 0) + 1,
              }));
            } catch {
              Alert.alert("Error", "Could not post comment. Try again.");
            }
          })();
        }}
        onToggleCommentLike={(id) => void toggleCommentLike(id)}
      />
      <ShareSheet
        visible={shareVisible}
        sharePayload={shareFromReel ? reelToSharePayload(shareFromReel) : null}
        onShareToUser={(selectedUser, payload) => {
          const initialMessages = buildShareChatMessages(payload);
          navigation.navigate("Home", {
            screen: "Chat",
            params: {
              chatId: String(selectedUser.profileId),
              peerName: selectedUser.userName || selectedUser.fullName,
              peerAvatarUrl: selectedUser.profileImage ?? undefined,
              initialMessages,
            },
          });
        }}
        onClose={() => {
          setShareVisible(false);
          setShareFromReel(null);
        }}
      />
      <PostOptionsSheet
        visible={!!menuReel}
        onClose={() => setMenuReel(null)}
        isOwnContent={menuReel ? isCurrentUserReelAuthor(user, menuReel) : false}
        contentLabel="reel"
        onDelete={
          menuReel && isCurrentUserReelAuthor(user, menuReel) ? () => requestDeleteReel(menuReel) : undefined
        }
        onReport={() => {
          if (menuReel) openReportPostFlow(menuReel.id, () => setMenuReel(null));
        }}
        onSave={() => {
          if (menuReel) {
            void (async () => {
              try {
                await savePost(Number(menuReel.id));
                const row = await findSavedCollectionIdForPost(Number(menuReel.id));
                setMenuReelSavedId(row);
                Alert.alert("Saved", "Added to your saved collection.");
              } catch (err) {
                Alert.alert("Error", "Could not save reel right now.");
              }
            })();
          }
        }}
        savedCollectionId={menuReelSavedId}
        onUnsave={
          menuReel && menuReelSavedId != null
            ? () => {
                void (async () => {
                  try {
                    await deleteSavedPost(menuReelSavedId);
                    setMenuReelSavedId(null);
                    setMenuReel(null);
                    Alert.alert("Removed", "Removed from saved.");
                  } catch {
                    Alert.alert("Error", "Could not remove from saved.");
                  }
                })();
              }
            : undefined
        }
      />

      {/* Upload Modal */}
      <Modal visible={showUploadModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.uploadSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Reel</Text>
              <Pressable onPress={() => setShowUploadModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </View>

            <TextInput
              style={styles.captionInput}
              placeholder="What's happening? Add a caption..."
              placeholderTextColor="#94A3B8"
              multiline
              value={uploadCaption}
              onChangeText={setUploadCaption}
            />

            <Pressable
              style={[styles.shareBtn, isUploading && styles.shareBtnDisabled]}
              onPress={handleUpload}
              disabled={isUploading}
            >
              {isUploading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.shareBtnText}>Share Reel</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#000000",
  },
  list: {
    flex: 1,
    backgroundColor: "#000000",
  },
  viewport: {
    flex: 1,
    backgroundColor: "#000000",
  },
  bg: {
    justifyContent: "flex-end", // Push overlay to bottom
    backgroundColor: "#000000",
  },
  videoErrorFallback: {
    backgroundColor: "#0F172A",
    alignItems: "center",
    justifyContent: "center",
  },
  videoErrorText: {
    color: "#E2E8F0",
    fontSize: 14,
    fontWeight: "600",
  },
  mediaFill: {
    ...StyleSheet.absoluteFillObject,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  topBar: {
    position: "absolute",
    top: 8,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    fontSize: 40,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -1.2,
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  cameraBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  topActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  mute: { color: "#FFFFFF", fontSize: 18 },

  /* Empty State */
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { color: "#FFFFFF", fontSize: 20, fontWeight: "800", marginBottom: 8 },
  emptySub: { color: "#94A3B8", fontSize: 14, textAlign: "center", marginBottom: 24 },
  createBtn: {
    backgroundColor: "#7C3AED",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  createBtnText: { color: "#FFFFFF", fontWeight: "700" },

  /* Modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  uploadSheet: {
    backgroundColor: "#1E293B",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  cancelText: { color: "#94A3B8", fontSize: 14, fontWeight: "600" },
  captionInput: {
    backgroundColor: "#0F172A",
    borderRadius: 16,
    padding: 16,
    color: "#FFFFFF",
    fontSize: 15,
    minHeight: 120,
    textAlignVertical: "top",
    marginBottom: 24,
  },
  shareBtn: {
    backgroundColor: "#7C3AED",
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  shareBtnDisabled: { opacity: 0.6 },
  shareBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});
