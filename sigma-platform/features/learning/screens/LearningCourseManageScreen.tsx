import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import type { LearningStackParamList } from "../../../navigation/types";
import {
  createLesson,
  deleteLesson,
  fetchCourseById,
  publishCourse,
  reorderLessons,
  updateCourse,
  updateLesson,
} from "../services/courseService";
import { learningCategories } from "../data/learning.data";
import ApiClient from "../../../services/ApiClient";
import {
  appendLocalMediaAsMultipartFile,
  MEDIA_UPLOAD_PATH,
  uploadVideoFromUri,
} from "../../../services/mediaService";
import { API_BASE_URL } from "../../../utils/CONSTANTS";

function extractUploadedUrlFromResponse(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const obj = payload as Record<string, unknown>;
  const direct = obj.url ?? obj.Url;
  if (typeof direct === "string" && direct.trim().length > 0) return direct;
  const nested = obj.data;
  if (nested && typeof nested === "object") {
    const nestedObj = nested as Record<string, unknown>;
    const nestedUrl = nestedObj.url ?? nestedObj.Url;
    if (typeof nestedUrl === "string" && nestedUrl.trim().length > 0) return nestedUrl;
  }
  return null;
}

/**
 * ImageKit / multipart pipelines use the filename for content-type hints. Unicode or special
 * characters in gallery names (e.g. "Tarlaları.jpg") often break uploads; use ASCII-only names.
 * On native, expo-image-manipulator always outputs JPEG — keep a .jpg name.
 */
function safeThumbnailUploadName(originalFileName: string, mimeType?: string | null): string {
  const ts = Date.now();
  if (Platform.OS !== "web") {
    return `thumb_${ts}.jpg`;
  }
  const lower = (originalFileName || "").toLowerCase();
  const mime = (mimeType || "").toLowerCase();
  const extFromName = lower.match(/\.([a-z0-9]+)$/)?.[1];
  let ext = "jpg";
  if (mime.includes("png") || extFromName === "png") ext = "png";
  else if (mime.includes("webp") || extFromName === "webp") ext = "webp";
  else if (mime.includes("gif") || extFromName === "gif") ext = "gif";
  return `thumb_${ts}.${ext}`;
}

/**
 * Web: `uploadImageFromUri` uses bare fetch (no axios unwrap / auth) and strips blob MIME,
 * producing application/octet-stream — backend then guesses type from filename; unicode names fail.
 * Native: use multipart helper (resize + JPEG). Both: ApiClient + ASCII filename.
 */
async function uploadCourseThumbnailReliable(
  localUri: string,
  fileName: string,
  folder: string,
  mimeType?: string | null,
): Promise<string> {
  const safeName = safeThumbnailUploadName(fileName, mimeType);

  const formData = new FormData();
  if (Platform.OS === "web") {
    const responseFile = await fetch(localUri);
    const originalBlob = await responseFile.blob();
    if (originalBlob.size === 0) {
      throw new Error("File blob is empty.");
    }
    const buf = await originalBlob.arrayBuffer();
    let mime = originalBlob.type;
    if (!mime || mime === "application/octet-stream") {
      if (safeName.endsWith(".png")) mime = "image/png";
      else if (safeName.endsWith(".webp")) mime = "image/webp";
      else if (safeName.endsWith(".gif")) mime = "image/gif";
      else mime = "image/jpeg";
    }
    const typedBlob = new Blob([buf], { type: mime });
    formData.append("file", typedBlob, safeName);
  } else {
    await appendLocalMediaAsMultipartFile(formData, localUri, safeName, "image");
  }

  const base = API_BASE_URL.endsWith("/") ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
  const uploadUrl = `${base}${MEDIA_UPLOAD_PATH}?folder=${encodeURIComponent(folder)}`;
  const response = await ApiClient.post<unknown>(uploadUrl, formData);
  const url = extractUploadedUrlFromResponse(response.data);
  if (!url) {
    throw new Error("Upload did not return a URL");
  }
  return url;
}

function parseId(s: string): number {
  const n = Number(s);
  if (!Number.isFinite(n)) return 0;
  return n;
}

export default function LearningCourseManageScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();
  const route = useRoute<RouteProp<LearningStackParamList, "LearningCourseManage">>();
  const courseId = parseId(route.params.courseId);
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ["course", courseId],
    queryFn: () => fetchCourseById(courseId),
    enabled: courseId > 0,
  });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string | null>(null);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const hydrated = useRef(false);
  const categorySuggestions = useMemo(() => {
    const query = category.trim().toLowerCase();
    if (!query) return learningCategories;
    return learningCategories.filter((item) => item.toLowerCase().includes(query));
  }, [category]);

  useEffect(() => {
    hydrated.current = false;
    setThumbnailPreviewUrl(null);
  }, [courseId]);

  const course = q.data;
  useEffect(() => {
    if (!course || hydrated.current) return;
    setTitle(course.title);
    setDescription(course.description ?? "");
    setCategory(course.category ?? "General");
    setThumbnailPreviewUrl(course.thumbnailUrl ?? null);
    hydrated.current = true;
  }, [course]);

  const saveMeta = useMutation({
    mutationFn: async () => {
      await updateCourse(courseId, {
        title: title.trim(),
        description: description.trim() || null,
        category: category.trim() || "General",
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["course", courseId] }),
  });

  const addLesson = useMutation({
    mutationFn: async () => {
      const t = newLessonTitle.trim();
      if (!t) return;
      await createLesson(courseId, { title: t });
      setNewLessonTitle("");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["course", courseId] }),
  });

  const removeLesson = useMutation({
    mutationFn: (lessonId: number) => deleteLesson(lessonId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["course", courseId] }),
  });

  const attachVideo = useMutation({
    mutationFn: async (lessonId: number) => {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permission needed", "Allow media library access to pick a video.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        quality: 1,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const folder = `courses/${courseId}/lessons`;
      const url = await uploadVideoFromUri(asset.uri, asset.fileName ?? "lesson.mp4", folder);
      await updateLesson(lessonId, { videoUrl: url });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["course", courseId] }),
  });

  const attachThumbnail = useMutation({
    mutationFn: async () => {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permission needed", "Allow media library access to pick a thumbnail.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      setThumbnailPreviewUrl(asset.uri);
      const folder = `courses/${courseId}/thumbnail`;
      const safeName = asset.fileName?.trim() || "thumb.jpg";
      const url = await uploadCourseThumbnailReliable(
        asset.uri,
        safeName,
        folder,
        (asset as { mimeType?: string }).mimeType,
      );
      setThumbnailPreviewUrl(url);
      await updateCourse(courseId, { thumbnailUrl: url });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["course", courseId] }),
    onError: (e: Error) =>
      Alert.alert("Thumbnail upload failed", e?.message ?? "Could not upload the image. Try another photo."),
  });

  const doPublish = useMutation({
    mutationFn: () => publishCourse(courseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["course", courseId] });
      Alert.alert("Published", "Your course is live.");
    },
    onError: (e: Error) => Alert.alert("Could not publish", e.message ?? "Check lessons have videos."),
  });

  const moveLesson = async (lessonId: number, direction: -1 | 1) => {
    if (!course) return;
    const sorted = [...course.lessons].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = sorted.findIndex((l) => l.id === lessonId);
    const j = idx + direction;
    if (idx < 0 || j < 0 || j >= sorted.length) return;
    const swapped = [...sorted];
    [swapped[idx], swapped[j]] = [swapped[j], swapped[idx]];
    const order = swapped.map((l, i) => ({ lessonId: l.id, sortOrder: i }));
    await reorderLessons(courseId, order);
    qc.invalidateQueries({ queryKey: ["course", courseId] });
  };

  if (courseId <= 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.err}>Invalid course.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Manage Course</Text>
        <View style={{ width: 20 }} />
      </View>
      {q.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : q.isError ? (
        <View style={styles.center}>
          <Text style={styles.err}>Could not load course.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.label}>Title</Text>
          <TextInput value={title} onChangeText={setTitle} style={styles.input} placeholder="Course title" />

          <Text style={styles.label}>Description</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            onFocus={() => setShowCategoryDropdown(false)}
            style={[styles.input, styles.multiline]}
            placeholder="Description"
            multiline
          />

          <Text style={styles.label}>Category</Text>
          <TextInput
            value={category}
            onChangeText={setCategory}
            onFocus={() => setShowCategoryDropdown(true)}
            style={styles.input}
            placeholder="Select or type category"
          />
          {showCategoryDropdown ? (
            <View style={styles.categoryDropdown}>
              {(categorySuggestions.length > 0 ? categorySuggestions : learningCategories).map((item: string) => (
                <Pressable
                  key={item}
                  style={styles.categoryDropdownItem}
                  onPress={() => {
                    setCategory(item);
                    setShowCategoryDropdown(false);
                  }}
                >
                  <Text style={styles.categoryDropdownText}>{item}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          <Pressable
            style={styles.secondaryBtn}
            onPress={() => saveMeta.mutate()}
            disabled={saveMeta.isPending}
          >
            <Text style={styles.secondaryBtnText}>{saveMeta.isPending ? "Saving…" : "Save details"}</Text>
          </Pressable>

          <Pressable style={styles.secondaryBtn} onPress={() => attachThumbnail.mutate()} disabled={attachThumbnail.isPending}>
            <Text style={styles.secondaryBtnText}>
              {attachThumbnail.isPending ? "Uploading…" : "Upload thumbnail"}
            </Text>
          </Pressable>
          {thumbnailPreviewUrl ? (
            <View style={styles.thumbnailPreviewWrap}>
              <Text style={styles.label}>Thumbnail preview</Text>
              <Image source={{ uri: thumbnailPreviewUrl }} style={styles.thumbnailPreviewImage} resizeMode="cover" />
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Lessons</Text>
          {[...(course?.lessons ?? [])]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((lesson) => (
              <View key={lesson.id} style={styles.lessonCard}>
                <Text style={styles.lessonTitle}>{lesson.title}</Text>
                <Text style={styles.lessonMeta}>{lesson.videoUrl ? "Video attached" : "No video yet"}</Text>
                <View style={styles.lessonActions}>
                  <Pressable style={styles.tinyBtn} onPress={() => moveLesson(lesson.id, -1)}>
                    <Text style={styles.tinyBtnText}>↑</Text>
                  </Pressable>
                  <Pressable style={styles.tinyBtn} onPress={() => moveLesson(lesson.id, 1)}>
                    <Text style={styles.tinyBtnText}>↓</Text>
                  </Pressable>
                  <Pressable style={styles.tinyBtn} onPress={() => attachVideo.mutate(lesson.id)} disabled={attachVideo.isPending}>
                    <Text style={styles.tinyBtnText}>Video</Text>
                  </Pressable>
                  <Pressable
                    style={styles.tinyBtnDanger}
                    onPress={() =>
                      Alert.alert("Delete lesson?", lesson.title, [
                        { text: "Cancel", style: "cancel" },
                        { text: "Delete", style: "destructive", onPress: () => removeLesson.mutate(lesson.id) },
                      ])
                    }
                  >
                    <Text style={styles.tinyBtnText}>✕</Text>
                  </Pressable>
                </View>
              </View>
            ))}

          <TextInput
            value={newLessonTitle}
            onChangeText={setNewLessonTitle}
            style={styles.input}
            placeholder="New lesson title"
          />
          <Pressable style={styles.secondaryBtn} onPress={() => addLesson.mutate()} disabled={addLesson.isPending}>
            <Text style={styles.secondaryBtnText}>{addLesson.isPending ? "Adding…" : "Add lesson"}</Text>
          </Pressable>

          <Pressable
            style={styles.primaryBtn}
            onPress={() => doPublish.mutate()}
            disabled={doPublish.isPending || course?.status === 1}
          >
            <Text style={styles.primaryBtnText}>
              {course?.status === 1 ? "Already published" : doPublish.isPending ? "Publishing…" : "Publish course"}
            </Text>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  err: { color: "#B91C1C", fontSize: 14 },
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
  content: { padding: 14, gap: 10, paddingBottom: 40 },
  label: { fontSize: 12, fontWeight: "700", color: "#64748B" },
  input: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#0F172A",
    backgroundColor: "#F8FAFC",
  },
  multiline: { minHeight: 80, textAlignVertical: "top" },
  categoryDropdown: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },
  categoryDropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  categoryDropdownText: { fontSize: 14, color: "#0F172A" },
  thumbnailPreviewWrap: { marginTop: 4, gap: 8 },
  thumbnailPreviewImage: {
    width: "100%",
    height: 170,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#E2E8F0",
  },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginTop: 8 },
  lessonCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 10,
    backgroundColor: "#FFFFFF",
    gap: 6,
  },
  lessonTitle: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  lessonMeta: { fontSize: 12, color: "#64748B" },
  lessonActions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tinyBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#E2E8F0",
  },
  tinyBtnDanger: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#FEE2E2",
  },
  tinyBtnText: { fontSize: 12, fontWeight: "700", color: "#334155" },
  secondaryBtn: {
    alignSelf: "flex-start",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#93C5FD",
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#FFFFFF",
  },
  secondaryBtnText: { color: "#1D4ED8", fontWeight: "700", fontSize: 12 },
  primaryBtn: {
    marginTop: 8,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
});
