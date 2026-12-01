import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import * as VideoThumbnails from "expo-video-thumbnails";
import type { Post } from "../../feed/types/feed.types";

const COLUMNS = 3;
const H_PAD = 0;
const COLUMN_GAP = 2;
const ROW_GAP = 2;

type Props = {
  posts: Post[];
  onPressPost?: (post: Post) => void;
};

function MasonryVideoTile({ uri }: { uri: string }) {
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });

  useEffect(() => {
    player.play();
  }, [player]);

  return <VideoView player={player} style={styles.image} contentFit="cover" nativeControls={false} />;
}

export default function DiscoverPostsMasonry({ posts, onPressPost }: Props) {
  const { width: screenW } = useWindowDimensions();
  const inner = screenW - H_PAD * 2 - COLUMN_GAP * (COLUMNS - 1);
  const tileSize = Math.max(1, Math.floor(inner / COLUMNS));
  const [thumbnailMap, setThumbnailMap] = useState<Record<string, string>>({});
  const inFlight = useRef<Set<string>>(new Set());

  const missingPreviewVideos = useMemo(
    () =>
      posts
        .filter((post) => post.feedKind === "reel" || post.mediaType === "video")
        .map((post) => getReelVideoUri(post))
        .filter((uri): uri is string => Boolean(uri && !thumbnailMap[uri])),
    [posts, thumbnailMap],
  );

  useEffect(() => {
    if (Platform.OS === "web") return;
    if (missingPreviewVideos.length === 0) return;
    let cancelled = false;

    const generate = async () => {
      for (const videoUri of missingPreviewVideos) {
        if (inFlight.current.has(videoUri)) continue;
        inFlight.current.add(videoUri);
        try {
          const result = await VideoThumbnails.getThumbnailAsync(videoUri, { time: 1000 });
          if (!cancelled && result?.uri) {
            setThumbnailMap((prev) => ({ ...prev, [videoUri]: result.uri }));
          }
        } catch {
          // Leave fallback placeholder when video frame extraction fails.
        } finally {
          inFlight.current.delete(videoUri);
        }
      }
    };

    void generate();
    return () => {
      cancelled = true;
    };
  }, [missingPreviewVideos]);

  const columns: Array<Array<{ post: Post; key: string; height: number }>> = Array.from({ length: COLUMNS }, () => []);
  const columnHeights = Array.from({ length: COLUMNS }, () => 0);

  posts.forEach((post, index) => {
    const isReel = post.feedKind === "reel" || post.mediaType === "video";
    const pattern = [1.0, 1.25, 0.9, 1.1];
    const multiplier = isReel ? 1.45 : pattern[index % pattern.length];
    const height = Math.max(tileSize, Math.round(tileSize * multiplier));
    const targetColumn = columnHeights.indexOf(Math.min(...columnHeights));
    columns[targetColumn].push({ post, key: `${post.id}-${index}`, height });
    columnHeights[targetColumn] += height + ROW_GAP;
  });

  return (
    <View style={styles.root}>
      {columns.map((column, colIdx) => (
        <View key={`column-${colIdx}`} style={[styles.column, colIdx < COLUMNS - 1 && { marginRight: COLUMN_GAP }]}>
          {column.map(({ post, key, height }, idx) => {
            const isReel = post.feedKind === "reel" || post.mediaType === "video";
            const videoUri = isReel ? getReelVideoUri(post) : undefined;
            const previewUri = getTilePreviewUri(post, isReel, thumbnailMap);
            return (
              <Pressable
                key={key}
                style={[styles.card, { width: tileSize, height }, idx < column.length - 1 && { marginBottom: ROW_GAP }]}
                onPress={() => onPressPost?.(post)}
              >
                {videoUri ? (
                  <MasonryVideoTile uri={videoUri} />
                ) : previewUri ? (
                  <Image source={{ uri: previewUri }} style={styles.image} />
                ) : (
                  <View style={styles.imageFallback} />
                )}
                {isReel ? (
                  <View style={styles.reelBadge}>
                    <Text style={styles.reelBadgeText}>Reel</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function getTilePreviewUri(post: Post, isReel: boolean, thumbnailMap: Record<string, string>): string | undefined {
  if (!isReel) return post.image;

  const firstMedia = post.mediaItems?.[0];
  if (firstMedia?.thumbnailUrl && firstMedia.thumbnailUrl.trim().length > 0) {
    return firstMedia.thumbnailUrl;
  }
  if (firstMedia?.url && !looksLikeVideoUrl(firstMedia.url)) {
    return firstMedia.url;
  }
  if (post.image && !looksLikeVideoUrl(post.image)) {
    return post.image;
  }
  const reelVideo = getReelVideoUri(post);
  if (reelVideo && thumbnailMap[reelVideo]) {
    return thumbnailMap[reelVideo];
  }
  return undefined;
}

function getReelVideoUri(post: Post): string | undefined {
  const videoMedia = post.mediaItems?.find((item) => item.mediaType === "video" && item.url);
  if (videoMedia?.url) return videoMedia.url;
  const firstMedia = post.mediaItems?.[0];
  if (firstMedia?.url && (firstMedia.mediaType === "video" || looksLikeVideoUrl(firstMedia.url))) return firstMedia.url;
  if (post.mediaType === "video" && post.image) return post.image;
  if (post.image && looksLikeVideoUrl(post.image)) return post.image;
  return undefined;
}

function looksLikeVideoUrl(url: string): boolean {
  return /\.(mp4|mov|webm|m3u8)(\?|$)/i.test(url);
}

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    paddingHorizontal: H_PAD,
    paddingTop: 0,
    alignItems: "flex-start",
  },
  column: {
    flexDirection: "column",
  },
  card: {
    borderRadius: 0,
    overflow: "hidden",
    backgroundColor: "#E2E8F0",
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#CBD5E1",
  },
  reelBadge: {
    position: "absolute",
    left: 6,
    bottom: 6,
    borderRadius: 999,
    backgroundColor: "rgba(15,23,42,0.75)",
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  reelBadgeText: {
    fontSize: 10,
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
