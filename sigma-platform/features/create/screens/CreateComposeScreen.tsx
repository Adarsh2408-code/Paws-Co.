import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { VideoView, useVideoPlayer } from "expo-video";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useMemo, useState } from "react";
import { searchHashtags } from "../../feed/services/hashtagApi";
import { publishPost, publishStory } from "../../feed/services/feedService";
import { validateCaption, validateHashtagsField } from "../../feed/utils/postValidation";
import { applyMentionToText, getActiveMentionAtCursor } from "../../feed/utils/commentMentions";
import { useUserSearch, type UserProfile } from "../../feed/hooks/useUserSearch";
import { InlineLoader, useToast } from "../../shared/components";
import { createCourse, fetchCourseById, updateCourse } from "../../learning/services/courseService";
import { learningCategories } from "../../learning/data/learning.data";
import { uploadImageFromUri } from "../../../services/mediaService";
import type { CreateStackParamList } from "../types/create.navigation.types";
import { composeTitle, previewAspectRatio, shareButtonLabel } from "../utils/createIntentMeta";

const MAX_INT32 = 2147483647;

function ComposeVideoPreview({ uri }: { uri: string }) {
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });

  useEffect(() => {
    player.play();
  }, [player]);

  return <VideoView player={player} style={styles.previewMedia} contentFit="cover" nativeControls={false} />;
}

function parseCourseListingId(raw: string): number | null {
  const value = raw.trim();
  if (!value) return null;
  if (!/^\d+$/.test(value)) return NaN;
  const id = Number(value);
  if (!Number.isFinite(id) || !Number.isInteger(id)) return NaN;
  if (id <= 0 || id > MAX_INT32) return NaN;
  return id;
}

export default function CreateComposeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CreateStackParamList>>();
  const route = useRoute<RouteProp<CreateStackParamList, "CreateCompose">>();
  const { intent, media, courseListingId: routeCourseId } = route.params;
  const { width } = useWindowDimensions();
  const previewWidth = width - 32;
  const mediaAspect = media?.width && media?.height ? media.width / media.height : undefined;
  const aspect = intent === "post" && mediaAspect ? mediaAspect : previewAspectRatio(intent);
  const previewHeight = Math.min(previewWidth / aspect, 440);

  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState("");
  const [location, setLocation] = useState("");
  const [tagPeopleVisible, setTagPeopleVisible] = useState(false);
  const [taggedUsers, setTaggedUsers] = useState<UserProfile[]>([]);
  const [closeFriendsOnly, setCloseFriendsOnly] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [courseListingIdText, setCourseListingIdText] = useState(
    routeCourseId != null && routeCourseId > 0 ? String(routeCourseId) : "",
  );
  const [courseCategory, setCourseCategory] = useState("");
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const { users, allUsers, query: userQuery, setQuery: setUserQuery, loading: usersLoading, error: usersError } =
    useUserSearch();
  const [captionSel, setCaptionSel] = useState({ start: 0, end: 0 });
  const { showToast } = useToast();
  const captionTooLong = caption.length > 2200;
  const taggedHandles = taggedUsers.map((u) => `@${u.userName}`);
  const selectedTagSuffix = taggedHandles.join(" ");
  const [hashtagSuggestions, setHashtagSuggestions] = useState<{ name: string; usageCount: number }[]>([]);
  const categorySuggestions = useMemo(() => {
    const query = courseCategory.trim().toLowerCase();
    if (!query) return learningCategories;
    return learningCategories.filter((category) => category.toLowerCase().includes(query));
  }, [courseCategory]);

  const mentionRange = useMemo(
    () => getActiveMentionAtCursor(caption, captionSel.start),
    [caption, captionSel.start],
  );
  const captionMentionSuggestions = useMemo(() => {
    if (!mentionRange) return [];
    const q = mentionRange.query.toLowerCase();
    const pool = allUsers ?? [];
    if (!q) return pool.slice(0, 8);
    return pool
      .filter(
        (u) =>
          u.userName.toLowerCase().includes(q) ||
          (u.fullName?.toLowerCase().includes(q) ?? false),
      )
      .slice(0, 8);
  }, [mentionRange, allUsers]);

  useEffect(() => {
    const t = setTimeout(() => {
      const tail = tags.split(/\s+/).pop() ?? "";
      const q = tail.replace(/^#/, "");
      void (async () => {
        try {
          if (q.length < 1) {
            const list = await searchHashtags({ take: 14 });
            setHashtagSuggestions(list.map((h) => ({ name: h.name, usageCount: h.usageCount })));
          } else {
            const list = await searchHashtags({ search: q, take: 14 });
            setHashtagSuggestions(list.map((h) => ({ name: h.name, usageCount: h.usageCount })));
          }
        } catch {
          setHashtagSuggestions([]);
        }
      })();
    }, 320);
    return () => clearTimeout(t);
  }, [tags]);

  const share = async () => {
    const capErr = validateCaption(caption);
    if (capErr) {
      showToast({ type: "error", message: capErr });
      return;
    }
    const tagErr = validateHashtagsField(tags);
    if (tagErr) {
      showToast({ type: "error", message: tagErr });
      return;
    }
    if (captionTooLong) return;
    setPublishing(true);
    setPublishError(null);
    const mt = media?.mediaType ?? "image";
    try {
      setUploadProgress(0.35);
      if (intent === "story" && media) {
        await publishStory({
          name: "Your Story",
          image: media.uri,
          mediaType: mt,
        });
        setUploadProgress(1);
        showToast({ type: "success", message: "Story published successfully" });
        navigation.popToTop();
        return;
      }
      setUploadProgress(0.15);
      const combinedTags = [tags.trim(), selectedTagSuffix].filter((value) => value.length > 0).join(" ").trim();
      let courseListingIdParsed: number | undefined;
      if (intent === "course") {
        const entered = parseCourseListingId(courseListingIdText);
        if (Number.isNaN(entered)) {
          showToast({ type: "error", message: `Course ID must be a valid number between 1 and ${MAX_INT32}.` });
          return;
        }
        if (typeof entered === "number" && entered > 0) {
          try {
            await fetchCourseById(entered);
            courseListingIdParsed = entered;
          } catch {
            showToast({ type: "error", message: "Course ID not found. Enter a valid course ID or leave blank to auto-create." });
            return;
          }
        } else {
          // Guardrail: auto-create a course if user starts from course create flow without an id.
          const fallbackTitle = caption.trim() || "Untitled course";
          const createdCourseId = await createCourse({
            title: fallbackTitle.slice(0, 120),
            description: location.trim() || undefined,
            category: courseCategory.trim() || undefined,
          });
          if (!Number.isFinite(createdCourseId) || createdCourseId <= 0) {
            throw new Error("Could not create course listing.");
          }
          courseListingIdParsed = Math.trunc(createdCourseId);
          setCourseListingIdText(String(courseListingIdParsed));

          // When creating a new course from compose flow, upload the selected image as thumbnail.
          if (media?.uri && media.mediaType === "image") {
            const folder = `courses/${courseListingIdParsed}/thumbnail`;
            const thumbnailUrl = await uploadImageFromUri(
              media.uri,
              `course_thumb_${Date.now()}.jpg`,
              folder,
            );
            await updateCourse(courseListingIdParsed, { thumbnailUrl });
          }
        }
      }
      await publishPost({
        caption,
        mediaUri: media?.uri,
        mediaType: mt,
        feedKind: intent === "reel" ? "reel" : intent === "text" ? "text" : "post",
        location: location.trim() || undefined,
        tags: combinedTags || undefined,
        intent: intent === "product" || intent === "course" || intent === "service" ? intent : undefined,
        courseListingId: courseListingIdParsed,
        visibility: 0,
        onUploadProgress: (r) => setUploadProgress(0.15 + r * 0.85),
      });
      setUploadProgress(1);
      showToast({ type: "success", message: intent === "reel" ? "Reel published successfully" : "Post shared successfully" });
      navigation.popToTop();
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : "Upload failed. Please retry.");
      showToast({ type: "error", message: "Upload failed. Please retry." });
    } finally {
      setPublishing(false);
    }
  };

  const isUserTagged = (user: UserProfile) => taggedUsers.some((u) => u.id === user.id);
  const toggleTaggedUser = (user: UserProfile) => {
    setTaggedUsers((prev) => {
      if (prev.some((u) => u.id === user.id)) {
        return prev.filter((u) => u.id !== user.id);
      }
      return [...prev, user];
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <Text style={styles.icon}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{composeTitle(intent)}</Text>
        <View style={{ width: 28 }} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {media ? (
          <View style={[styles.previewWrap, { width: previewWidth, height: previewHeight }]}>
            {media.mediaType === "image" ? (
              <Image source={{ uri: media.uri }} style={styles.previewMedia} resizeMode="cover" />
            ) : (
              <ComposeVideoPreview uri={media.uri} />
            )}
          </View>
          ) : (
            <View style={[styles.previewWrap, { width: previewWidth, height: 180, alignItems: "center", justifyContent: "center" }]}>
              <Text style={styles.storyHint}>Text-only post preview</Text>
            </View>
          )}
          <View style={styles.previewGrid}>
            <Pressable style={styles.previewGridItem}>
              {media ? (
              <Image source={{ uri: media.uri }} style={styles.previewGridImage} />
              ) : null}
              <Text style={styles.previewGridMeta}>{media ? media.mediaType.toUpperCase() : "TEXT"}</Text>
            </Pressable>
          </View>

          {intent === "story" ? (
            <Text style={styles.storyHint}>
              Full-screen for viewers, like other story apps — not a feed post, so there is no caption here.
            </Text>
          ) : null}

          {(intent === "post" ||
            intent === "reel" ||
            intent === "text" ||
            intent === "product" ||
            intent === "course" ||
            intent === "service") && (
            <View style={styles.section}>
              <Text style={styles.label}>Caption</Text>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                onSelectionChange={(e) => setCaptionSel(e.nativeEvent.selection)}
                style={styles.input}
                placeholder="Write a caption…"
                placeholderTextColor="#94A3B8"
                multiline
              />
              {captionMentionSuggestions.length > 0 && mentionRange ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tagSuggestScroll}>
                  {captionMentionSuggestions.map((u) => (
                    <Pressable
                      key={u.id}
                      style={styles.tagSuggestChip}
                      onPress={() => {
                        const next = applyMentionToText(caption, mentionRange, u.userName);
                        setCaption(next.text);
                        setCaptionSel({ start: next.cursor, end: next.cursor });
                      }}
                    >
                      <Text style={styles.tagSuggestText}>
                        @{u.userName} · {u.fullName}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
              <Text style={[styles.helper, captionTooLong && styles.helperError]}>
                {captionTooLong ? "Caption exceeds 2200 characters." : `${caption.length}/2200`}
              </Text>
            </View>
          )}

          {(intent === "post" ||
            intent === "reel" ||
            intent === "text" ||
            intent === "product" ||
            intent === "course" ||
            intent === "service") && (
            <View style={styles.section}>
              <Text style={styles.label}>Hashtags & mentions</Text>
              <TextInput
                value={tags}
                onChangeText={setTags}
                style={styles.input}
                placeholder="#design @studio"
                placeholderTextColor="#94A3B8"
              />
              {hashtagSuggestions.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tagSuggestScroll}>
                  {hashtagSuggestions.map((h) => (
                    <Pressable
                      key={h.name}
                      style={styles.tagSuggestChip}
                      onPress={() => {
                        const next = tags.trim().length > 0 ? `${tags.trim()} #${h.name}` : `#${h.name}`;
                        setTags(`${next} `);
                      }}
                    >
                      <Text style={styles.tagSuggestText}>
                        #{h.name} · {h.usageCount}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
            </View>
          )}

          {(intent === "post" || intent === "product" || intent === "course" || intent === "service") && (
            <View style={styles.section}>
              <Text style={styles.label}>Location</Text>
              <TextInput
                value={location}
                onChangeText={setLocation}
                style={styles.input}
                placeholder="Add location"
                placeholderTextColor="#94A3B8"
              />
            </View>
          )}

          {intent === "course" && (
            <View style={styles.section}>
              <Text style={styles.label}>Category</Text>
              <TextInput
                value={courseCategory}
                onChangeText={setCourseCategory}
                onFocus={() => setShowCategoryDropdown(true)}
                style={styles.input}
                placeholder="Select or type category"
                placeholderTextColor="#94A3B8"
              />
              {showCategoryDropdown ? (
                <View style={styles.categoryDropdown}>
                  {(categorySuggestions.length > 0 ? categorySuggestions : learningCategories).map((category) => (
                    <Pressable
                      key={category}
                      style={styles.categoryDropdownItem}
                      onPress={() => {
                        setCourseCategory(category);
                        setShowCategoryDropdown(false);
                      }}
                    >
                      <Text style={styles.categoryDropdownText}>{category}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              <Text style={styles.label}>Published course ID</Text>
              <Text style={styles.hint}>Optional: leave blank to auto-create a course listing before publish.</Text>
              <TextInput
                value={courseListingIdText}
                onChangeText={setCourseListingIdText}
                onFocus={() => setShowCategoryDropdown(false)}
                style={styles.input}
                placeholder="e.g. 12"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
              />
            </View>
          )}

          {intent === "story" && (
            <View style={styles.rowBetween}>
              <View style={styles.rowText}>
                <Text style={styles.labelInline}>Close friends</Text>
                <Text style={styles.hint}>Only people on your list see this story</Text>
              </View>
              <Switch value={closeFriendsOnly} onValueChange={setCloseFriendsOnly} trackColor={{ false: "#CBD5E1", true: "#93C5FD" }} thumbColor={closeFriendsOnly ? "#2563EB" : "#F8FAFC"} />
            </View>
          )}

          {intent === "reel" && (
            <Pressable style={styles.fakeRow}>
              <Text style={styles.labelInline}>Sound</Text>
              <Text style={styles.chevron}>Browse library ›</Text>
            </Pressable>
          )}

          {(intent === "post" || intent === "product" || intent === "course" || intent === "service") && (
            <>
              <Pressable style={styles.fakeRow} onPress={() => setTagPeopleVisible(true)}>
                <Text style={styles.labelInline}>Tag people</Text>
                <Text style={styles.chevron}>{taggedUsers.length > 0 ? `${taggedUsers.length} selected ›` : "›"}</Text>
              </Pressable>
              {taggedUsers.length > 0 ? (
                <View style={styles.taggedChipWrap}>
                  {taggedUsers.map((user) => (
                    <Pressable
                      key={user.id}
                      style={styles.tagChip}
                      onPress={() => toggleTaggedUser(user)}
                    >
                      <Text style={styles.tagChipText}>@{user.userName} ✕</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>

        <View style={styles.footer}>
          {publishError ? (
            <View style={styles.retryRow}>
              <Text style={styles.error}>{publishError}</Text>
              <Pressable style={styles.retryBtn} onPress={() => void share()} disabled={publishing}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </Pressable>
            </View>
          ) : null}
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${Math.max(6, Math.round(uploadProgress * 100))}%` }]} />
          </View>
          <Pressable disabled={publishing || captionTooLong} style={[styles.shareBtn, (publishing || captionTooLong) && styles.shareBtnDisabled]} onPress={() => void share()}>
            {publishing ? <InlineLoader color="#FFFFFF" /> : <Text style={styles.shareBtnText}>{shareButtonLabel(intent)}</Text>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <Modal visible={tagPeopleVisible} animationType="slide" onRequestClose={() => setTagPeopleVisible(false)}>
        <SafeAreaView style={styles.tagModal}>
          <View style={styles.tagModalHeader}>
            <Pressable
              onPress={() => {
                setTagPeopleVisible(false);
                setUserQuery("");
              }}
            >
              <Text style={styles.tagModalCancel}>Cancel</Text>
            </Pressable>
            <Text style={styles.tagModalTitle}>Tag People</Text>
            <Pressable
              onPress={() => {
                setTagPeopleVisible(false);
                setUserQuery("");
              }}
            >
              <Text style={styles.tagModalDone}>Done</Text>
            </Pressable>
          </View>
          <View style={styles.tagSearchWrap}>
            <TextInput
              value={userQuery}
              onChangeText={setUserQuery}
              placeholder="Search users..."
              placeholderTextColor="#94A3B8"
              style={styles.tagSearchInput}
            />
          </View>
          {taggedUsers.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagPreviewRow}>
              {taggedUsers.map((user) => (
                <Pressable key={`selected-${user.id}`} style={styles.tagPreviewChip} onPress={() => toggleTaggedUser(user)}>
                  <Text style={styles.tagPreviewChipText}>@{user.userName} ✕</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          <ScrollView style={styles.tagList} contentContainerStyle={styles.tagListContent} keyboardShouldPersistTaps="handled">
            {usersLoading ? (
              <View style={styles.tagCenter}>
                <ActivityIndicator size="small" color="#2563EB" />
                <Text style={styles.tagCenterText}>Loading users...</Text>
              </View>
            ) : usersError ? (
              <View style={styles.tagCenter}>
                <Text style={styles.tagErrorText}>{usersError}</Text>
              </View>
            ) : users.length === 0 ? (
              <View style={styles.tagCenter}>
                <Text style={styles.tagCenterText}>No users found.</Text>
              </View>
            ) : (
              users.map((user) => {
                const selected = isUserTagged(user);
                return (
                  <Pressable
                    key={user.id}
                    style={styles.tagRow}
                    onPress={() => toggleTaggedUser(user)}
                  >
                    <View style={styles.tagAvatar} />
                    <View style={styles.tagUserBody}>
                      <Text style={styles.tagUserName}>{user.fullName || user.userName}</Text>
                      <Text style={styles.tagUserHandle}>@{user.userName}</Text>
                    </View>
                    <View style={[styles.tagCheckbox, selected && styles.tagCheckboxSelected]}>
                      {selected ? <Text style={styles.tagCheckboxText}>✓</Text> : null}
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  header: {
    height: 52,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  icon: { fontSize: 22, color: "#0F172A", fontWeight: "600" },
  headerTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  storyHint: { fontSize: 13, color: "#64748B", lineHeight: 19, marginBottom: 8 },
  previewWrap: {
    alignSelf: "center",
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#0F172A",
    marginBottom: 16,
  },
  previewMedia: { width: "100%", height: "100%" },
  section: { marginBottom: 16, gap: 8 },
  label: { fontSize: 13, fontWeight: "700", color: "#475569" },
  input: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0F172A",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingVertical: 8,
  },
  rowText: { flex: 1, marginRight: 12 },
  labelInline: { fontSize: 15, fontWeight: "700", color: "#0F172A" },
  hint: { fontSize: 12, color: "#64748B", marginTop: 2 },
  fakeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
    marginBottom: 8,
  },
  taggedChipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  tagChip: {
    borderRadius: 999,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tagChipText: { fontSize: 12, color: "#1D4ED8", fontWeight: "700" },
  chevron: { fontSize: 14, color: "#64748B", fontWeight: "600" },
  helper: { marginTop: -2, fontSize: 12, color: "#64748B" },
  helperError: { color: "#DC2626", fontWeight: "600" },
  categoryDropdown: {
    borderRadius: 12,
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
  previewGrid: { flexDirection: "row", gap: 8, marginBottom: 12 },
  previewGridItem: { width: 78, borderRadius: 10, overflow: "hidden", borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC" },
  previewGridImage: { width: "100%", height: 78 },
  previewGridMeta: { fontSize: 10, textAlign: "center", paddingVertical: 4, color: "#475569", fontWeight: "700" },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === "ios" ? 24 : 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  shareBtn: {
    backgroundColor: "#2563EB",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  shareBtnDisabled: { opacity: 0.5 },
  shareBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  error: { color: "#DC2626", fontSize: 12, fontWeight: "600", marginBottom: 6 },
  retryRow: { gap: 8, marginBottom: 8 },
  retryBtn: {
    alignSelf: "flex-start",
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryBtnText: { fontSize: 13, fontWeight: "800", color: "#1D4ED8" },
  tagSuggestScroll: { marginTop: 8, maxHeight: 44 },
  tagSuggestChip: {
    marginRight: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  tagSuggestText: { fontSize: 12, color: "#334155", fontWeight: "600" },
  progressBar: { height: 6, borderRadius: 999, backgroundColor: "#E2E8F0", marginBottom: 8, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#2563EB" },
  tagModal: { flex: 1, backgroundColor: "#FFFFFF" },
  tagModalHeader: {
    height: 52,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tagModalCancel: { color: "#64748B", fontSize: 14, fontWeight: "600" },
  tagModalTitle: { color: "#0F172A", fontSize: 16, fontWeight: "800" },
  tagModalDone: { color: "#2563EB", fontSize: 14, fontWeight: "700" },
  tagSearchWrap: { paddingHorizontal: 16, paddingVertical: 10 },
  tagSearchInput: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    height: 42,
    paddingHorizontal: 12,
    color: "#0F172A",
    fontSize: 14,
  },
  tagPreviewRow: { gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  tagPreviewChip: {
    borderRadius: 999,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tagPreviewChipText: { fontSize: 12, color: "#1D4ED8", fontWeight: "700" },
  tagList: { flex: 1 },
  tagListContent: { paddingHorizontal: 16, paddingBottom: 20 },
  tagCenter: { paddingVertical: 20, alignItems: "center", gap: 8 },
  tagCenterText: { color: "#64748B", fontSize: 13, fontWeight: "600" },
  tagErrorText: { color: "#DC2626", fontSize: 13, fontWeight: "600" },
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  tagAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#E2E8F0" },
  tagUserBody: { flex: 1 },
  tagUserName: { color: "#0F172A", fontSize: 14, fontWeight: "700" },
  tagUserHandle: { color: "#64748B", fontSize: 12, marginTop: 2 },
  tagCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  tagCheckboxSelected: { borderColor: "#2563EB", backgroundColor: "#2563EB" },
  tagCheckboxText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
});
