import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import type { LearningStackParamList } from "../../../navigation/types";
import { fetchCourseById, markLessonComplete, updateLessonProgress } from "../services/courseService";
import { VideoView, useVideoPlayer } from "expo-video";

const SKIP_SECONDS = 10;
const CONTROLS_HIDE_DELAY = 3000;

function parseId(s: string): number {
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

function formatTime(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function LessonVideoPlayer({
  videoUrl,
  initialPositionSeconds,
  onProgress,
  onComplete,
}: {
  videoUrl: string;
  initialPositionSeconds: number;
  onProgress: (seconds: number) => void;
  onComplete: () => void;
}) {
  const videoRef = useRef<VideoView>(null);
  const lastReported = useRef(0);
  const didSeek = useRef(false);
  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playerStatus, setPlayerStatus] = useState<"idle" | "loading" | "readyToPlay" | "error">("idle");
  const [positionMillis, setPositionMillis] = useState(0);
  const [durationMillis, setDurationMillis] = useState(0);
  const [progressWidth, setProgressWidth] = useState(0);

  const player = useVideoPlayer({ uri: videoUrl }, (instance) => {
    instance.loop = false;
    instance.muted = false;
    instance.timeUpdateEventInterval = 1;
  });

  useEffect(() => {
    lastReported.current = 0;
    didSeek.current = false;
    setPlaybackError(null);
    setPositionMillis(0);
    setDurationMillis(0);
    setIsEnded(false);
    setShowControls(true);
    setPlayerStatus("loading");
    player.play();
  }, [player, videoUrl, initialPositionSeconds]);

  useEffect(() => {
    player.muted = isMuted;
  }, [isMuted, player]);

  const scheduleHideControls = useCallback(() => {
    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }
    if (!isPlaying || isEnded) return;
    hideControlsTimer.current = setTimeout(() => {
      setShowControls(false);
    }, CONTROLS_HIDE_DELAY);
  }, [isEnded, isPlaying]);

  useEffect(() => {
    if (showControls) {
      scheduleHideControls();
    }
    return () => {
      if (hideControlsTimer.current) {
        clearTimeout(hideControlsTimer.current);
      }
    };
  }, [scheduleHideControls, showControls]);

  useEffect(() => {
    const sourceLoad = player.addListener("sourceLoad", () => {
      setDurationMillis(Math.max(0, player.duration * 1000));
      if (!didSeek.current && initialPositionSeconds > 0) {
        player.currentTime = initialPositionSeconds;
        didSeek.current = true;
      }
    });
    const statusChange = player.addListener("statusChange", (event) => {
      setPlayerStatus(event.status);
      if (event.status === "error") {
        setPlaybackError(event.error?.message ?? "Video playback error");
      } else if (playbackError) {
        setPlaybackError(null);
      }
    });
    const playingChange = player.addListener("playingChange", (event) => {
      setIsPlaying(event.isPlaying);
      if (event.isPlaying) {
        setIsEnded(false);
      }
    });
    const timeUpdate = player.addListener("timeUpdate", (event) => {
      const position = Math.max(0, event.currentTime * 1000);
      setPositionMillis(position);
      setDurationMillis(Math.max(0, player.duration * 1000));
      const sec = Math.floor(event.currentTime);
      if (sec - lastReported.current >= 5) {
        lastReported.current = sec;
        onProgress(sec);
      }
    });
    const playToEnd = player.addListener("playToEnd", () => {
      const sec = Math.floor(player.duration || player.currentTime || 0);
      onProgress(sec);
      onComplete();
      setIsPlaying(false);
      setIsEnded(true);
      setShowControls(true);
    });

    return () => {
      sourceLoad.remove();
      statusChange.remove();
      playingChange.remove();
      timeUpdate.remove();
      playToEnd.remove();
    };
  }, [initialPositionSeconds, onComplete, onProgress, playbackError, player]);

  const progressRatio = durationMillis > 0 ? Math.min(1, Math.max(0, positionMillis / durationMillis)) : 0;
  const isLoading = playerStatus === "loading" && !playbackError;

  const seekToSeconds = useCallback(
    (seconds: number) => {
      const durationSeconds = durationMillis > 0 ? durationMillis / 1000 : player.duration || 0;
      const nextSeconds = Math.min(Math.max(0, seconds), durationSeconds || Number.MAX_SAFE_INTEGER);
      player.currentTime = nextSeconds;
      setPositionMillis(nextSeconds * 1000);
      setIsEnded(false);
      onProgress(Math.floor(nextSeconds));
      setShowControls(true);
      scheduleHideControls();
    },
    [durationMillis, onProgress, player, scheduleHideControls]
  );

  const togglePlay = useCallback(() => {
    setShowControls(true);
    if (isEnded) {
      seekToSeconds(0);
      player.play();
      return;
    }
    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  }, [isEnded, isPlaying, player, seekToSeconds]);

  const skipBy = useCallback(
    (seconds: number) => {
      seekToSeconds(player.currentTime + seconds);
    },
    [player, seekToSeconds]
  );

  const handleProgressLayout = useCallback((event: LayoutChangeEvent) => {
    setProgressWidth(event.nativeEvent.layout.width);
  }, []);

  const handleProgressPress = useCallback(
    (event: GestureResponderEvent) => {
      if (!durationMillis || !progressWidth) return;
      const nextRatio = Math.min(1, Math.max(0, event.nativeEvent.locationX / progressWidth));
      seekToSeconds((durationMillis / 1000) * nextRatio);
    },
    [durationMillis, progressWidth, seekToSeconds]
  );

  const toggleControls = useCallback(() => {
    setShowControls((current) => {
      const next = !current;
      if (next) {
        scheduleHideControls();
      }
      return next;
    });
  }, [scheduleHideControls]);

  const enterFullscreen = useCallback(() => {
    setShowControls(true);
    void videoRef.current?.enterFullscreen();
  }, []);

  const startPictureInPicture = useCallback(() => {
    setShowControls(true);
    void videoRef.current?.startPictureInPicture().catch(() => {
      setPlaybackError("Picture in Picture is not available on this device.");
    });
  }, []);

  return (
    <View style={styles.videoWrap}>
      <Pressable style={styles.videoSurface} onPress={toggleControls}>
        <VideoView
          ref={videoRef}
          player={player}
          style={styles.video}
          contentFit="contain"
          nativeControls={false}
          fullscreenOptions={{ enable: true }}
          allowsPictureInPicture
          startsPictureInPictureAutomatically
        />
        {showControls ? (
          <View style={styles.playerOverlay} pointerEvents="box-none">
            <View style={styles.topControls}>
              <Pressable style={styles.iconBtn} onPress={() => setIsMuted((prev) => !prev)}>
                <Text style={styles.iconBtnText}>{isMuted ? "Unmute" : "Mute"}</Text>
              </Pressable>
              <View style={styles.topRightControls}>
                <Pressable style={styles.iconBtn} onPress={startPictureInPicture}>
                  <Text style={styles.iconBtnText}>PiP</Text>
                </Pressable>
                <Pressable style={styles.iconBtn} onPress={enterFullscreen}>
                  <Text style={styles.iconBtnText}>Full</Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.middleControls}>
              <Pressable style={styles.skipBtn} onPress={() => skipBy(-SKIP_SECONDS)}>
                <Text style={styles.skipBtnText}>-10s</Text>
              </Pressable>
              <Pressable style={styles.bigPlayBtn} onPress={togglePlay}>
                <Text style={styles.bigPlayBtnText}>{isEnded ? "Replay" : isPlaying ? "Pause" : "Play"}</Text>
              </Pressable>
              <Pressable style={styles.skipBtn} onPress={() => skipBy(SKIP_SECONDS)}>
                <Text style={styles.skipBtnText}>+10s</Text>
              </Pressable>
            </View>
            <View style={styles.bottomControls}>
              <View style={styles.timeRow}>
                <Text style={styles.videoTimeText}>{formatTime(positionMillis)}</Text>
                <Text style={styles.videoTimeText}>{formatTime(durationMillis)}</Text>
              </View>
              <Pressable style={styles.progressHitbox} onPress={handleProgressPress} onLayout={handleProgressLayout}>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${progressRatio * 100}%` }]} />
                  <View style={[styles.progressThumb, { left: `${progressRatio * 100}%` }]} />
                </View>
              </Pressable>
            </View>
          </View>
        ) : null}
        {isLoading ? (
          <View style={styles.playerLoader} pointerEvents="none">
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : null}
      </Pressable>
      {playbackError ? <Text style={styles.err}>Video playback error: {playbackError}</Text> : null}
    </View>
  );
}

export default function LearningLessonPlayerScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();
  const route = useRoute<RouteProp<LearningStackParamList, "LearningLessonPlayer">>();
  const courseId = parseId(route.params.courseId);
  const lessonId = parseId(route.params.lessonId);
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ["course", courseId],
    queryFn: () => fetchCourseById(courseId),
    enabled: courseId > 0,
  });

  const course = q.data;
  const sortedLessons = course ? [...course.lessons].sort((a, b) => a.sortOrder - b.sortOrder) : [];
  const lessonIndex = Math.max(0, sortedLessons.findIndex((l) => l.id === lessonId));
  const lesson = sortedLessons[lessonIndex];
  const nextLesson = sortedLessons[lessonIndex + 1];

  const progressMutation = useMutation({
    mutationFn: (sec: number) => updateLessonProgress(courseId, lessonId, sec),
  });

  const completeMutation = useMutation({
    mutationFn: () => markLessonComplete(courseId, lessonId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["course", courseId] }),
  });

  if (courseId <= 0 || lessonId <= 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.err}>Invalid lesson.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Lesson</Text>
        <View style={{ width: 20 }} />
      </View>
      {q.isLoading || !course ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : !lesson ? (
        <View style={styles.center}>
          <Text style={styles.err}>Lesson not found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {lesson.videoUrl ? (
            <LessonVideoPlayer
              videoUrl={lesson.videoUrl}
              initialPositionSeconds={lesson.lastPositionSeconds}
              onProgress={(sec) => progressMutation.mutate(sec)}
              onComplete={() => completeMutation.mutate()}
            />
          ) : (
            <View style={styles.videoPlaceholder}>
              <Text style={styles.videoPlaceholderText}>No video URL for this lesson.</Text>
            </View>
          )}
          <View style={styles.infoCard}>
            <Text style={styles.lessonTitle}>{lesson.title}</Text>
            <Text style={styles.lessonMeta}>{course.title}</Text>
          </View>
          <View style={styles.moduleCard}>
            <Text style={styles.moduleTitle}>Lessons</Text>
            {sortedLessons.map((item, idx) => (
              <View key={item.id} style={styles.moduleRow}>
                <Text style={styles.moduleRowText}>
                  {idx + 1}. {item.title}
                </Text>
                <Text style={styles.moduleRowMeta}>
                  {item.isCompleted ? "Done" : idx === lessonIndex ? "Now" : "Pending"}
                </Text>
              </View>
            ))}
          </View>
          {nextLesson ? (
            <Pressable
              style={styles.primaryBtn}
              onPress={() => {
                completeMutation.mutate();
                navigation.replace("LearningLessonPlayer", {
                  courseId: String(course.id),
                  lessonId: String(nextLesson.id),
                });
              }}
            >
              <Text style={styles.primaryBtnText}>Next: {nextLesson.title}</Text>
            </Pressable>
          ) : (
            <Pressable
              style={styles.primaryBtn}
              onPress={() => {
                completeMutation.mutate();
                navigation.navigate("LearningCourseDetails", { courseId: String(course.id) });
              }}
            >
              <Text style={styles.primaryBtnText}>Back to course</Text>
            </Pressable>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  err: { color: "#B91C1C" },
  topBar: {
    height: 56,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, fontWeight: "700", color: "#1A1C1C" },
  title: { fontSize: 16, fontWeight: "800", color: "#1A1C1C" },
  content: { padding: 14, gap: 12, paddingBottom: 24 },
  videoWrap: { gap: 8 },
  videoSurface: {
    height: 220,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#020617",
  },
  video: { width: "100%", height: "100%", backgroundColor: "#020617" },
  playerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "space-between",
    backgroundColor: "rgba(2,6,23,0.35)",
    padding: 10,
  },
  topControls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  topRightControls: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    borderRadius: 999,
    backgroundColor: "rgba(15,23,42,0.82)",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  iconBtnText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  middleControls: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 18 },
  skipBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15,23,42,0.82)",
  },
  skipBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900" },
  bigPlayBtn: {
    minWidth: 76,
    height: 58,
    borderRadius: 29,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  bigPlayBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
  bottomControls: { gap: 6 },
  timeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  videoTimeText: { fontSize: 11, color: "#E2E8F0", fontWeight: "800" },
  progressHitbox: { paddingVertical: 8 },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: "rgba(226,232,240,0.45)",
  },
  progressFill: { height: "100%", borderRadius: 999, backgroundColor: "#FF0000" },
  progressThumb: {
    position: "absolute",
    top: -4,
    width: 13,
    height: 13,
    marginLeft: -6,
    borderRadius: 7,
    backgroundColor: "#FF0000",
  },
  playerLoader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(2,6,23,0.25)",
  },
  videoPlaceholder: {
    height: 220,
    borderRadius: 12,
    backgroundColor: "#1E293B",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  videoPlaceholderText: { color: "#E2E8F0", textAlign: "center" },
  infoCard: { borderRadius: 10, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", padding: 10, gap: 4 },
  lessonTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  lessonMeta: { fontSize: 12, color: "#64748B" },
  moduleCard: { borderRadius: 10, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#FFFFFF", padding: 10, gap: 6 },
  moduleTitle: { fontSize: 13, fontWeight: "800", color: "#0F172A", marginBottom: 2 },
  moduleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  moduleRowText: { flex: 1, fontSize: 12, color: "#334155" },
  moduleRowMeta: { fontSize: 11, color: "#64748B", fontWeight: "700" },
  primaryBtn: { borderRadius: 10, backgroundColor: "#2563EB", paddingVertical: 11, paddingHorizontal: 12 },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12, textAlign: "center" },
});
