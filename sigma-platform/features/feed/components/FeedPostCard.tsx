import { useEffect, useRef } from "react";
import { VideoView, useVideoPlayer } from "expo-video";
import { Animated, FlatList, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { CommonActions, useNavigation } from "@react-navigation/native";
import { State, TapGestureHandler } from "react-native-gesture-handler";
import { SvgXml } from "react-native-svg";
import { postCommentsIconXml, postDetailsIconXml, postLikeIconXml, postRepostIconXml, postShareIconXml, tintPostIcon } from "../../shared/icons/postIcons";
import type { Post } from "../types/feed.types";
import { renderMentionText } from "../utils/renderMentionText";
import DiamondAvatar from "../../shared/components/DiamondAvatar";
import CaptionLinkPreview from "./CaptionLinkPreview";

const POST_TYPE_COURSE = 8;

function FeedVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });

  useEffect(() => {
    player.play();
  }, [player]);

  return <VideoView player={player} style={styles.postImageFill} contentFit="cover" nativeControls={false} />;
}

type Props = {
  post: Post;
  onOpenDetails?: () => void;
  /** ⋮ menu (delete / report / save). If omitted, ⋮ falls back to `onOpenDetails`. */
  onOpenMenu?: () => void;
  onToggleLike?: () => void;
  onOpenComments?: () => void;
  onOpenShare?: () => void;
  onRepost?: () => void;
  onPressMention?: (userName: string) => void;
  liked?: boolean;
  likesCount?: number;
  commentsCount?: number;
};

export default function FeedPostCard({
  post,
  onOpenDetails,
  onOpenMenu,
  onToggleLike,
  onOpenComments,
  onOpenShare,
  onRepost,
  onPressMention,
  liked,
  likesCount,
  commentsCount,
}: Props) {
  const navigation = useNavigation();
  const { width: winW } = useWindowDimensions();
  const onMorePress = () => {
    if (onOpenMenu) onOpenMenu();
    else onOpenDetails?.();
  };
  const likeScale = useRef(new Animated.Value(1)).current;
  const burstScale = useRef(new Animated.Value(0)).current;
  const burstOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(likeScale, { toValue: 1.2, useNativeDriver: true, speed: 28, bounciness: 9 }),
      Animated.spring(likeScale, { toValue: 1, useNativeDriver: true, speed: 24, bounciness: 7 }),
    ]).start();
  }, [liked, likeScale]);

  const repostMatch = post.caption.match(/^Repost from @([A-Za-z0-9._-]+):\s*/);
  const originalHandle = repostMatch?.[1];
  const isRepost = Boolean(repostMatch) || post.caption.startsWith("Repost:");
  const canRepost = post.feedKind !== "reel";
  const renderedCaption = repostMatch ? post.caption.replace(/^Repost from @[A-Za-z0-9._-]+:\s*/, "") : post.caption.replace(/^Repost:\s*/, "");
  const displayLikesCount = likesCount ?? post.likesCount ?? 0;
  const displayCommentsCount = commentsCount ?? post.commentCount ?? 0;
  const displaySharesCount = post.sharesCount ?? 0;
  const displayRepostsCount = post.repostsCount ?? 0;

  const openCourse = () => {
    const id = post.courseSummary?.id;
    if (id == null) return;
    navigation.dispatch(
      CommonActions.navigate({
        name: "Learning",
        params: { screen: "LearningCourseDetails", params: { courseId: String(id) } },
      }),
    );
  };

  const slides =
    post.mediaItems && post.mediaItems.length > 0
      ? post.mediaItems
      : post.image && post.mediaType
        ? [{ url: post.image, mediaType: post.mediaType }]
        : [];

  const mediaBoxStyle = [
    styles.mediaTapBox,
    post.imageRatio === "fourByFive"
      ? styles.postImageFourByFive
      : post.imageRatio === "sixteenByNine"
        ? styles.postImageSixteenByNine
        : post.imageRatio === "nineBySixteen"
          ? styles.postImageNineBySixteen
          : styles.postImageSquare,
  ];

  const renderSlide = ({ item }: { item: { url: string; mediaType: "image" | "video" } }) => (
    <View style={[mediaBoxStyle, slides.length > 1 ? { width: winW } : null]}>
      {item.mediaType === "video" ? (
        <FeedVideo uri={item.url} />
      ) : (
        <Image source={{ uri: item.url }} style={styles.postImageFill} />
      )}
    </View>
  );

  if (slides.length === 0) {
    return (
      <View style={[styles.postCard, styles.textOnlyPostCard]}>
        <View style={styles.textOnlyLayout}>
          <DiamondAvatar uri={post.avatar} size={42} backgroundColor="#CBD5E1" />
          <View style={styles.textOnlyContent}>
            <View style={styles.textOnlyHeader}>
              <View style={styles.textOnlyHeaderLeft}>
                <Text style={styles.postUsername}>{post.username}</Text>
                <Text style={styles.textOnlyTime}>{post.timeLabel}</Text>
              </View>
              <Pressable onPress={(e) => { e.stopPropagation(); onMorePress(); }} hitSlop={8}>
                <SvgXml xml={tintPostIcon(postDetailsIconXml, "#707884")} width={14} height={14} />
              </Pressable>
            </View>

            <Pressable onPress={onOpenDetails} accessibilityRole="button">
              <Text style={styles.textOnlyCaption}>
                {renderMentionText(renderedCaption, onPressMention, styles.mentionText, `text-post-${post.id}`)}
              </Text>
            </Pressable>

            {post.location ? (
              <Text style={styles.inlineLocation}>📍 {post.location}</Text>
            ) : null}

            <CaptionLinkPreview caption={renderedCaption} />

            <View style={styles.textOnlyActions}>
              <Pressable style={styles.actionWithCount} onPress={(e) => { e.stopPropagation(); onToggleLike?.(); }}>
                <Animated.View style={{ transform: [{ scale: likeScale }] }}>
                  <SvgXml xml={tintPostIcon(postLikeIconXml, liked ? "#E11D48" : "#707884")} width={18} height={18} />
                </Animated.View>
                <Text style={styles.textOnlyActionText}>{displayLikesCount}</Text>
              </Pressable>
              <Pressable style={styles.actionWithCount} onPress={(e) => { e.stopPropagation(); onOpenComments?.(); }}>
                <SvgXml xml={tintPostIcon(postCommentsIconXml, "#707884")} width={18} height={18} />
                <Text style={styles.textOnlyActionText}>{displayCommentsCount}</Text>
              </Pressable>
              <Pressable style={styles.actionWithCount} onPress={(e) => { e.stopPropagation(); onOpenShare?.(); }}>
                <SvgXml xml={tintPostIcon(postShareIconXml, "#707884")} width={18} height={18} />
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.postCard}>
      {isRepost ? (
        <View style={styles.repostBanner}>
          <Text style={styles.repostBannerText}>
            {post.username} reposted {originalHandle ? `from @${originalHandle}` : "this"}
          </Text>
        </View>
      ) : null}
      <View style={styles.postHeader}>
        <View style={styles.postHeaderLeft}>
          <DiamondAvatar uri={post.avatar} size={32} backgroundColor="#CBD5E1" />
          <View style={styles.postAuthorBlock}>
            <Text style={styles.postUsername}>{post.username}</Text>
            {post.location ? <Text style={styles.postLocation}>{post.location}</Text> : null}
          </View>
        </View>
        {/* <Pressable onPress={(e) => { e.stopPropagation(); onMorePress(); }} hitSlop={8}>
          <SvgXml xml={tintPostIcon(postDetailsIconXml, "#1A1C1C")} width={18} height={18} />
        </Pressable> */}
      </View>

      <TapGestureHandler
        numberOfTaps={2}
        onHandlerStateChange={({ nativeEvent }) => {
          if (nativeEvent.state === State.END) {
            onToggleLike?.();
            burstScale.setValue(0.2);
            burstOpacity.setValue(1);
            Animated.parallel([
              Animated.timing(burstScale, { toValue: 1, duration: 260, useNativeDriver: true }),
              Animated.timing(burstOpacity, { toValue: 0, duration: 320, useNativeDriver: true }),
            ]).start();
          }
        }}
      >
        {slides.length > 1 ? (
          <View>
            <FlatList
              data={slides}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(_, i) => `${post.id}-slide-${i}`}
              renderItem={renderSlide}
              nestedScrollEnabled
            />
            <Animated.Text style={[styles.burstHeart, { opacity: burstOpacity, transform: [{ scale: burstScale }] }]}>♥</Animated.Text>
          </View>
        ) : slides.length === 1 ? (
          <View style={mediaBoxStyle}>
            {slides[0].mediaType === "video" ? (
              <FeedVideo uri={slides[0].url} />
            ) : slides[0].mediaType === "image" ? (
              <Image source={{ uri: slides[0].url }} style={styles.postImageFill} />
            ) : null}
            <Animated.Text style={[styles.burstHeart, { opacity: burstOpacity, transform: [{ scale: burstScale }] }]}>♥</Animated.Text>
          </View>
        ) : (
          <View style={mediaBoxStyle}>
            <View style={styles.textPostFill}>
              <Text style={styles.textPostLabel}>Text-only post</Text>
            </View>
            <Animated.Text style={[styles.burstHeart, { opacity: burstOpacity, transform: [{ scale: burstScale }] }]}>♥</Animated.Text>
          </View>
        )}
      </TapGestureHandler>

      <View style={styles.postContent}>
        <View style={styles.postActions}>
          <View style={styles.postActionsLeft}>
            <Pressable
              style={styles.actionWithCount}
              onPress={(event) => {
                event.stopPropagation();
                onToggleLike?.();
              }}
              hitSlop={8}
            >
              <Animated.View style={{ transform: [{ scale: likeScale }] }}>
                <SvgXml xml={tintPostIcon(postLikeIconXml, liked ? "#E11D48" : "#1A1C1C")} width={20} height={20} />
              </Animated.View>
              <Text style={styles.actionCountText}>{displayLikesCount.toLocaleString()}</Text>
            </Pressable>
            <Pressable
              style={styles.actionWithCount}
              onPress={(event) => {
                event.stopPropagation();
                onOpenComments?.();
              }}
              hitSlop={8}
            >
              <SvgXml xml={tintPostIcon(postCommentsIconXml, "#1A1C1C")} width={20} height={20} />
              <Text style={styles.actionCountText}>{displayCommentsCount.toLocaleString()}</Text>
            </Pressable>
            <Pressable
              style={styles.actionWithCount}
              onPress={(event) => {
                event.stopPropagation();
                onOpenShare?.();
              }}
              hitSlop={8}
            >
              <SvgXml xml={tintPostIcon(postShareIconXml, "#1A1C1C")} width={20} height={20} />
              <Text style={styles.actionCountText}>{displaySharesCount.toLocaleString()}</Text>
            </Pressable>
            {canRepost ? (
              <Pressable
                style={styles.actionWithCount}
                onPress={(event) => {
                  event.stopPropagation();
                  onRepost?.();
                }}
                hitSlop={8}
              >
                <SvgXml xml={tintPostIcon(postRepostIconXml, "#1A1C1C")} width={20} height={20} />
                <Text style={styles.actionCountText}>{displayRepostsCount.toLocaleString()}</Text>
              </Pressable>
            ) : null}
          </View>
          <Pressable onPress={(e) => { e.stopPropagation(); onMorePress(); }} hitSlop={8}>
            <SvgXml xml={tintPostIcon(postDetailsIconXml, "#1A1C1C")} width={16} height={16} />
          </Pressable>
        </View>

        <Pressable
          onPress={(event) => {
            event.stopPropagation?.();
            onOpenDetails?.();
          }}
          accessibilityRole="button"
          accessibilityLabel="View full post"
        >
          <Text style={styles.captionText}>
            <Text style={styles.captionUser}>{post.username} </Text>
            {renderMentionText(renderedCaption, onPressMention, styles.mentionText, `post-caption-${post.id}`)}
          </Text>
        </Pressable>

        {post.location ? (
          <Text style={styles.inlineLocation}>📍 {post.location}</Text>
        ) : null}

        <CaptionLinkPreview caption={renderedCaption} />

        {post.postType === POST_TYPE_COURSE && post.courseSummary ? (
          <Pressable style={styles.courseCard} onPress={(e) => { e.stopPropagation(); openCourse(); }}>
            {post.courseSummary.thumbnailUrl ? (
              <Image source={{ uri: post.courseSummary.thumbnailUrl }} style={styles.courseThumb} />
            ) : (
              <View style={[styles.courseThumb, styles.courseThumbPlaceholder]}>
                <Text style={styles.courseThumbGlyph}>▶</Text>
              </View>
            )}
            <View style={styles.courseCardBody}>
              <Text style={styles.courseCardTag}>Course</Text>
              <Text style={styles.courseCardTitle} numberOfLines={2}>
                {post.courseSummary.title}
              </Text>
              <Text style={styles.courseCardMeta}>
                {post.courseSummary.isFree ? "Free" : `$${post.courseSummary.price}`} · View course
              </Text>
            </View>
          </Pressable>
        ) : null}

        <Pressable
          onPress={(event) => {
            event.stopPropagation();
            onOpenComments?.();
          }}
        >
          <Text style={styles.commentsText}>{commentsCount != null ? `View all ${commentsCount} comments` : post.commentsLabel}</Text>
        </Pressable>
        <Text style={styles.timeText}>{post.timeLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  postCard: { backgroundColor: "#FFFFFF" },
  repostBanner: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
    backgroundColor: "#F8FAFC",
  },
  repostBannerText: { fontSize: 12, fontWeight: "700", color: "#334155" },
  postHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  postHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  postAuthorBlock: { flexDirection: "column" },
  postUsername: { fontSize: 14, fontWeight: "700", color: "#1A1C1C" },
  postLocation: { fontSize: 11, fontWeight: "500", color: "#64748B", marginTop: 1 },
  postMore: { fontSize: 22, color: "#3F4752" },
  mediaTapBox: { width: "100%", overflow: "hidden", backgroundColor: "#EEEEEE" },
  postImage: { width: "100%", backgroundColor: "#EEEEEE" },
  postImageFill: { width: "100%", height: "100%" },
  textPostFill: { width: "100%", height: "100%", backgroundColor: "#F8FAFC", alignItems: "center", justifyContent: "center" },
  textPostLabel: { color: "#64748B", fontWeight: "700", fontSize: 13 },
  burstHeart: { position: "absolute", alignSelf: "center", top: "45%", fontSize: 72, color: "#FFFFFF", textShadowColor: "rgba(0,0,0,0.25)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8 },
  postImageSquare: { aspectRatio: 1 },
  postImageFourByFive: { aspectRatio: 4 / 5 },
  postImageSixteenByNine: { aspectRatio: 16 / 9 },
  postImageNineBySixteen: { aspectRatio: 9 / 16 },
  postContent: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 },
  postActions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  postActionsLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  actionWithCount: { flexDirection: "row", alignItems: "center", gap: 4 },
  actionCountText: { fontSize: 12, color: "#1A1C1C", fontWeight: "700" },
  postActionIcon: { fontSize: 18, color: "#1A1C1C" },
  captionText: { fontSize: 14, color: "#1A1C1C", lineHeight: 20 },
  captionUser: { fontWeight: "700" },
  mentionText: { color: "#2563EB", fontWeight: "700" },
  commentsText: { marginTop: 6, fontSize: 12, color: "#3F4752", fontWeight: "500" },
  inlineLocation: { marginTop: 8, fontSize: 13, color: "#334155", fontWeight: "600" },
  timeText: { marginTop: 6, marginBottom: 6, fontSize: 10, color: "#707884", textTransform: "uppercase", letterSpacing: 0.8 },
  courseCard: {
    marginTop: 10,
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    backgroundColor: "#EFF6FF",
    overflow: "hidden",
    alignItems: "stretch",
  },
  courseThumb: { width: 88, height: 88, backgroundColor: "#DBEAFE" },
  courseThumbPlaceholder: { alignItems: "center", justifyContent: "center" },
  courseThumbGlyph: { fontSize: 28, color: "#2563EB" },
  courseCardBody: { flex: 1, padding: 10, justifyContent: "center", gap: 4 },
  courseCardTag: { fontSize: 11, fontWeight: "800", color: "#1D4ED8", textTransform: "uppercase" },
  courseCardTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  courseCardMeta: { fontSize: 12, fontWeight: "600", color: "#334155" },
  textOnlyPostCard: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  textOnlyLayout: { flexDirection: "row", paddingHorizontal: 16, gap: 12 },
  textOnlyContent: { flex: 1 },
  textOnlyHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  textOnlyHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  textOnlyTime: { fontSize: 12, color: "#94A3B8", fontWeight: "500" },
  textOnlyCaption: { fontSize: 15, color: "#1A1C1C", lineHeight: 22 },
  textOnlyActions: { flexDirection: "row", alignItems: "center", gap: 24, marginTop: 12 },
  textOnlyActionText: { fontSize: 13, color: "#64748B", fontWeight: "600" },
});
