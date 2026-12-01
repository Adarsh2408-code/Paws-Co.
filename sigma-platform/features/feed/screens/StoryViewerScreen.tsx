import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { VideoView, useVideoPlayer } from "expo-video";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { GestureHandlerRootView, PanGestureHandler } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVerticalDismissPan } from "../hooks/useVerticalDismissPan";
import { getStoryById, getStoryInsights, markStoryViewed, replyToStory } from "../services/feedService";
import type { FeedStackParamList } from "../../../navigation/types";
import type { Story, StorySlide } from "../types/feed.types";
import { getSlidesForStory } from "../utils/storySlides";

const IMAGE_MS = 5200;
const { height: SCREEN_H } = Dimensions.get("window");

function StoryVideoSlide({ uri, onEnd }: { uri: string; onEnd: () => void }) {
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.loop = false;
    instance.muted = false;
  });

  useEffect(() => {
    player.play();
    const subscription = player.addListener("playToEnd", onEnd);
    return () => subscription.remove();
  }, [onEnd, player]);

  return <VideoView player={player} style={styles.media} contentFit="cover" nativeControls={false} />;
}

export default function StoryViewerScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const route = useRoute<RouteProp<FeedStackParamList, "StoryViewer">>();
  const { storyId } = route.params;
  const insets = useSafeAreaInsets();
  const [story, setStory] = useState<Story | null>(null);
  const [slides, setSlides] = useState<StorySlide[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const imageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slidesRef = useRef<StorySlide[]>([]);
  const indexRef = useRef(0);
  slidesRef.current = slides;
  indexRef.current = index;

  const translateY = useRef(new Animated.Value(0)).current;

  const handleDismiss = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const dismissPan = useVerticalDismissPan({
    translateY,
    maxTranslate: SCREEN_H,
    closeThreshold: 120,
    velocityClose: 900,
    onDismiss: handleDismiss,
  });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const s = await getStoryById(storyId);
      if (cancelled) return;
      if (!s) {
        setLoading(false);
        queueMicrotask(() => navigation.goBack());
        return;
      }
      if (s.pendingAdd) {
        setLoading(false);
        queueMicrotask(() => navigation.goBack());
        return;
      }
      setStory(s);
      setSlides(getSlidesForStory(s));
      if (s.isOwner && s.id !== "story-you") {
        try {
          const insights = await getStoryInsights(s.id);
          if (!cancelled && insights) {
            setStory(insights);
            setSlides(getSlidesForStory(insights));
          }
        } catch {
          // keep base story if insights call fails
        }
      }
      if (!s.isOwner && s.id !== "story-you") {
        try {
          await markStoryViewed(s.id);
        } catch {
          // no-op for best-effort view tracking
        }
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [storyId, navigation]);

  useEffect(() => {
    translateY.setValue(0);
  }, [storyId, translateY]);

  const clearImgTimer = useCallback(() => {
    if (imageTimer.current) {
      clearTimeout(imageTimer.current);
      imageTimer.current = null;
    }
  }, []);

  const goNext = useCallback(() => {
    clearImgTimer();
    const list = slidesRef.current;
    const i = indexRef.current;
    if (list.length === 0) return;
    if (i >= list.length - 1) {
      navigation.goBack();
      return;
    }
    setIndex(i + 1);
  }, [clearImgTimer, navigation]);

  const goPrev = useCallback(() => {
    clearImgTimer();
    const i = indexRef.current;
    if (i <= 0) {
      navigation.goBack();
      return;
    }
    setIndex(i - 1);
  }, [clearImgTimer, navigation]);

  const slide = slides[index];
  const canReply = !!story && !story.isOwner && story.id !== "story-you";

  const sendReply = useCallback(async () => {
    if (!story || !canReply || sendingReply) return;
    const message = replyText.trim();
    if (!message) return;
    try {
      setSendingReply(true);
      await replyToStory(story.id, message);
      setReplyText("");
    } catch {
      Alert.alert("Reply failed", "Please try again.");
    } finally {
      setSendingReply(false);
    }
  }, [canReply, replyText, sendingReply, story]);

  useEffect(() => {
    if (!slide || slide.mediaType !== "image") return;
    clearImgTimer();
    imageTimer.current = setTimeout(() => {
      goNext();
    }, IMAGE_MS);
    return clearImgTimer;
  }, [slide, index, goNext, clearImgTimer]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <StatusBar style="light" />
        <ActivityIndicator color="#FFFFFF" size="large" />
      </View>
    );
  }

  if (!story || slides.length === 0 || !slide) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.gestureRoot}>
      <PanGestureHandler
        onGestureEvent={dismissPan.onGestureEvent}
        onHandlerStateChange={dismissPan.onHandlerStateChange}
        activeOffsetY={[-1, 14]}
        failOffsetX={[-48, 48]}
      >
        <Animated.View style={[styles.root, { transform: [{ translateY }] }]}>
          <StatusBar style="light" />

          {slide.mediaType === "image" ? (
            <Image source={{ uri: slide.uri }} style={styles.media} resizeMode="cover" />
          ) : (
            <StoryVideoSlide uri={slide.uri} onEnd={goNext} />
          )}

          <LinearGradient
            colors={["rgba(0,0,0,0.65)", "rgba(0,0,0,0.15)", "transparent"]}
            locations={[0, 0.35, 1]}
            style={[styles.topGrad, { paddingTop: insets.top + 8, pointerEvents: "box-none" }]}
          >
            <View style={styles.headerRow}>
              <Pressable onPress={() => navigation.goBack()} hitSlop={14} accessibilityRole="button" accessibilityLabel="Close">
                <Text style={styles.close}>✕</Text>
              </Pressable>
              <Text style={styles.name} numberOfLines={1}>
                {story.name}
              </Text>
              <View style={{ width: 32 }} />
            </View>
            <View style={styles.progressRow}>
              {slides.map((s, i) => (
                <View key={s.id} style={styles.progressSegWrap}>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        i < index && styles.progressFillDone,
                        i === index && styles.progressFillActive,
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
          </LinearGradient>

          <View
            style={[
              styles.tapZones,
              {
                top: insets.top + 96,
                bottom: canReply ? Math.max(insets.bottom, 10) + 52 : 0,
                pointerEvents: "box-none",
              },
            ]}
          >
            <Pressable style={styles.tapLeft} onPress={goPrev} accessibilityRole="button" accessibilityLabel="Previous" />
            <Pressable style={styles.tapRight} onPress={goNext} accessibilityRole="button" accessibilityLabel="Next" />
          </View>

          {story.isOwner ? (
            <View style={[styles.ownerInsights, { bottom: insets.bottom + 20 }]}>
              <Text style={styles.insightText}>
                Seen by {story.viewersCount ?? 0} • Replies {story.repliesCount ?? 0}
              </Text>
              {(story.replyDetails ?? []).slice(0, 2).map((reply, idx) => (
                <Text key={`${reply.userId}-${idx}`} style={styles.insightSubText} numberOfLines={1}>
                  {reply.userName}: {reply.message}
                </Text>
              ))}
            </View>
          ) : null}

          {canReply ? (
            <View style={[styles.replyBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
              <TextInput
                value={replyText}
                onChangeText={setReplyText}
                placeholder="Reply to story..."
                placeholderTextColor="#94A3B8"
                style={styles.replyInput}
                editable={!sendingReply}
              />
              <Pressable onPress={() => void sendReply()} disabled={sendingReply || !replyText.trim()} style={styles.replyButton}>
                <Text style={styles.replyButtonText}>{sendingReply ? "..." : "Send"}</Text>
              </Pressable>
            </View>
          ) : null}
        </Animated.View>
      </PanGestureHandler>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  gestureRoot: { flex: 1, backgroundColor: "#000000" },
  root: { flex: 1, backgroundColor: "#000000" },
  loading: { flex: 1, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" },
  media: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  topGrad: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  close: { color: "#FFFFFF", fontSize: 22, fontWeight: "300" },
  name: { flex: 1, textAlign: "center", color: "#FFFFFF", fontSize: 15, fontWeight: "700", marginHorizontal: 8 },
  progressRow: { flexDirection: "row", gap: 4 },
  progressSegWrap: { flex: 1 },
  progressTrack: { height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.35)", overflow: "hidden" },
  progressFill: { height: "100%", width: "0%", backgroundColor: "#FFFFFF" },
  progressFillDone: { width: "100%" },
  progressFillActive: { width: "100%", opacity: 1 },
  tapZones: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    zIndex: 1,
  },
  tapLeft: { flex: 1 },
  tapRight: { flex: 1 },
  replyBar: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  replyInput: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    paddingHorizontal: 14,
    color: "#0F172A",
    backgroundColor: "rgba(255,255,255,0.95)",
  },
  replyButton: {
    height: 42,
    minWidth: 64,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    backgroundColor: "#2563EB",
  },
  replyButtonText: { color: "#FFFFFF", fontWeight: "700" },
  ownerInsights: {
    position: "absolute",
    left: 12,
    right: 12,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  insightText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
  insightSubText: { color: "#E2E8F0", fontSize: 11, marginTop: 3 },
});
