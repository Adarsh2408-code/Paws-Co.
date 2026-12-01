import { useEffect, useRef } from "react";
import { Animated, Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { postCommentsIconXml, postDetailsIconXml, postLikeIconXml, postRepostIconXml, postShareIconXml, tintPostIcon } from "../../shared/icons/postIcons";
import type { ReelItem } from "../types/reels.types";
import DiamondAvatar from "../../shared/components/DiamondAvatar";

type Props = {
  reel: ReelItem;
  liked: boolean;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  repostsCount: number;
  onToggleLike: () => void;
  onOpenComments: () => void;
  onOpenShare: () => void;
  onRepost?: () => void;
  onOpenMenu?: () => void;
};

export default function ReelOverlay({
  reel,
  liked,
  likesCount,
  commentsCount,
  sharesCount,
  repostsCount,
  onToggleLike,
  onOpenComments,
  onOpenShare,
  onRepost,
  onOpenMenu,
}: Props) {
  const likeScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(likeScale, { toValue: 1.2, useNativeDriver: true, speed: 28, bounciness: 9 }),
      Animated.spring(likeScale, { toValue: 1, useNativeDriver: true, speed: 24, bounciness: 7 }),
    ]).start();
  }, [liked, likeScale]);

  return (
    <View style={styles.container}>
      {/* Meta info (Left-aligned) */}
      <View style={styles.leftMeta}>
        <View style={styles.authorRow}>
          <DiamondAvatar uri={reel.avatar} size={32} backgroundColor="#CBD5E1" borderColor="#0095F6" borderWidth={1} />
          <Text style={styles.username}>{reel.username}</Text>
          <Pressable style={styles.followBtn}>
            <Text style={styles.followText}>Connect</Text>
          </Pressable>
        </View>
        <Text style={styles.caption} numberOfLines={2}>{reel.caption}</Text>
        <View style={styles.audioPill}>
          <Text style={styles.musicIcon}>♪</Text>
          <Text style={styles.audioText}>{reel.audioLabel}</Text>
        </View>
      </View>

      {/* Action Bar (Horizontal bottom bar) */}
      <View style={styles.actionBar}>
        <Pressable style={styles.actionBlock} onPress={onToggleLike}>
          <Animated.View style={{ transform: [{ scale: likeScale }] }}>
            <SvgXml xml={tintPostIcon(postLikeIconXml, liked ? "#E11D48" : "#FFFFFF")} width={24} height={24} />
          </Animated.View>
          <Text style={styles.actionCount}>{likesCount.toLocaleString()}</Text>
        </Pressable>

        <Pressable style={styles.actionBlock} onPress={onOpenComments}>
          <SvgXml xml={tintPostIcon(postCommentsIconXml, "#FFFFFF")} width={24} height={24} />
          <Text style={styles.actionCount}>{commentsCount.toLocaleString()}</Text>
        </Pressable>

        <Pressable style={styles.actionBlock} onPress={onOpenShare}>
          <SvgXml xml={tintPostIcon(postShareIconXml, "#FFFFFF")} width={24} height={24} />
          <Text style={styles.actionCount}>{sharesCount.toLocaleString()}</Text>
        </Pressable>

        <Pressable style={styles.actionBlock} onPress={onRepost}>
          <SvgXml xml={tintPostIcon(postRepostIconXml, "#FFFFFF")} width={24} height={24} />
          <Text style={styles.actionCount}>{repostsCount.toLocaleString()}</Text>
        </Pressable>

        <View style={styles.flexFiller} />

        <Pressable style={styles.detailsBtn} onPress={onOpenMenu}>
          <SvgXml xml={tintPostIcon(postDetailsIconXml, "#FFFFFF")} width={18} height={18} />
        </Pressable>

        <Image source={{ uri: reel.albumArt }} style={styles.album} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    gap: 16,
  },
  leftMeta: {
    gap: 10,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  username: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    ...Platform.select({
      web: { textShadow: "0 1px 4px rgba(0,0,0,0.5)" },
      default: {
        textShadowColor: "rgba(0,0,0,0.5)",
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
      },
    }),
  },
  followBtn: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 3,
  },
  followText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  caption: {
    color: "#FFFFFF",
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "500",
    ...Platform.select({
      web: { textShadow: "0 1px 6px rgba(0,0,0,0.5)" },
      default: {
        textShadowColor: "rgba(0,0,0,0.5)",
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 6,
      },
    }),
  },
  audioPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.4)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 15,
    alignSelf: "flex-start",
  },
  musicIcon: { color: "#FFFFFF", fontSize: 12 },
  audioText: { color: "#FFFFFF", fontSize: 12, fontWeight: "500" },

  /* Horizontal Action Bar */
  actionBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 20,
  },
  actionBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionCount: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  flexFiller: {
    flex: 1,
  },
  detailsBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  album: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
});
