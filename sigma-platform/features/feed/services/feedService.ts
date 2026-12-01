import type { Post, Story } from "../types/feed.types";
import { posts as initialPosts, stories as initialStories } from "../data/feed.data";
import ApiClient from "../../../services/ApiClient";
import { queryClient } from "../../../utils/queryClient";
import { appendLocalMediaAsMultipartFile, uploadImageFromUri, uploadVideoFromUri } from "../../../services/mediaService";
import { AuthStorage } from "../../../utils/AuthStorage";
import { API_BASE_URL } from "../../../utils/CONSTANTS";

let storiesState: Story[] = [...initialStories];
let postsState: Post[] = [...initialPosts];

type BackendPostMedia = {
  mediaUrl: string;
  sortOrder: number;
  thumbnailUrl?: string | null;
  mediaKind: number;
};

type BackendPost = {
  id: number;
  userId: string;
  userName?: string;
  content: string;
  hashtags?: string | null;
  location?: string | null;
  mediaUrl?: string | null;
  postType: number;
  created: string;
  commentCount?: number;
  likesCount?: number;
  shareCount?: number;
  repostCount?: number;
  userProfileImage?: string | null;
  viewCount?: number;
  medias?: BackendPostMedia[] | null;
  course?: {
    id: number;
    title: string;
    thumbnailUrl?: string | null;
    isFree: boolean;
    price: number;
  } | null;
};

type BackendStoryPerson = {
  userId: string;
  userName: string;
  profileImage?: string | null;
};

type BackendStoryReply = BackendStoryPerson & {
  message: string;
  createdAt: string;
};

type BackendStory = {
  id: number;
  postId: number;
  authorUserId: string;
  authorUserName: string;
  authorProfileImage?: string | null;
  mediaUrl?: string | null;
  content?: string | null;
  expiration: string;
  created: string;
  replies: number;
  viewerCount: number;
  isOwner: boolean;
  hasViewed: boolean;
  viewerDetails?: BackendStoryPerson[];
  replyDetails?: BackendStoryReply[];
};

export async function getFeedStories(): Promise<Story[]> {
  try {
    const me = await AuthStorage.getUser();
    const meId = me?.id ?? me?.userId ?? "";

    const response = await ApiClient.get<BackendStory[]>("/Stories?activeOnly=true");
    const all = Array.isArray(response.data) ? response.data : [];

    const mapped: Story[] = all
      .filter((s) => !!s.mediaUrl)
      .map((s) => ({
        id: String(s.id),
        postId: String(s.postId),
        authorUserId: s.authorUserId,
        name: s.authorUserName || "user",
        image: s.mediaUrl || "",
        mediaType: s.mediaUrl?.toLowerCase().endsWith(".mp4") ? "video" : "image",
        content: s.content ?? "",
        expiration: s.expiration,
        viewersCount: s.viewerCount,
        repliesCount: s.replies,
        isOwner: s.authorUserId === meId || s.isOwner,
        hasViewed: s.hasViewed,
        viewerDetails: (s.viewerDetails ?? []).map((v) => ({
          userId: v.userId,
          userName: v.userName,
          profileImage: v.profileImage ?? null,
        })),
        replyDetails: (s.replyDetails ?? []).map((r) => ({
          userId: r.userId,
          userName: r.userName,
          message: r.message,
          createdAt: r.createdAt,
          profileImage: r.profileImage ?? null,
        })),
      }));

    const yourLiveStory = mapped.find((s) => s.authorUserId === meId);
    const others = mapped.filter((s) => s.authorUserId !== meId);

    const yourStoryCard: Story = yourLiveStory
      ? { ...yourLiveStory, name: "Your Story", pendingAdd: false, isOwner: true }
      : { ...initialStories[0], id: "story-you", pendingAdd: true, name: "Add story", isOwner: true };

    storiesState = [yourStoryCard, ...others];
    return [...storiesState];
  } catch (err) {
    console.error("Failed to fetch stories", err);
    return Promise.resolve([...storiesState]);
  }
}

export async function getStoryById(id: string): Promise<Story | null> {
  if (id === "story-you") {
    const mine = storiesState.find((s) => s.id === "story-you");
    return mine ? { ...mine } : null;
  }

  const storyId = Number(id);
  if (!Number.isFinite(storyId)) return null;

  const response = await ApiClient.get<BackendStory>(`/Stories/${storyId}`);
  const s = response.data;
  return {
    id: String(s.id),
    postId: String(s.postId),
    authorUserId: s.authorUserId,
    name: s.authorUserName || "user",
    image: s.mediaUrl || "",
    mediaType: s.mediaUrl?.toLowerCase().endsWith(".mp4") ? "video" : "image",
    content: s.content ?? "",
    expiration: s.expiration,
    viewersCount: s.viewerCount,
    repliesCount: s.replies,
    isOwner: s.isOwner,
    hasViewed: s.hasViewed,
    viewerDetails: (s.viewerDetails ?? []).map((v) => ({
      userId: v.userId,
      userName: v.userName,
      profileImage: v.profileImage ?? null,
    })),
    replyDetails: (s.replyDetails ?? []).map((r) => ({
      userId: r.userId,
      userName: r.userName,
      message: r.message,
      createdAt: r.createdAt,
      profileImage: r.profileImage ?? null,
    })),
  };
}

export async function markStoryViewed(storyId: string): Promise<void> {
  const id = Number(storyId);
  if (!Number.isFinite(id)) return;
  await ApiClient.post(`/Stories/${id}/view`, {});
}

export async function replyToStory(storyId: string, message: string): Promise<void> {
  const id = Number(storyId);
  if (!Number.isFinite(id)) return;
  await ApiClient.post(`/Stories/${id}/reply`, { message });
}

export async function getStoryInsights(storyId: string): Promise<Story | null> {
  const id = Number(storyId);
  if (!Number.isFinite(id)) return null;

  const response = await ApiClient.get<BackendStory>(`/Stories/${id}/insights`);
  const s = response.data;
  return {
    id: String(s.id),
    postId: String(s.postId),
    authorUserId: s.authorUserId,
    name: s.authorUserName || "user",
    image: s.mediaUrl || "",
    mediaType: s.mediaUrl?.toLowerCase().endsWith(".mp4") ? "video" : "image",
    content: s.content ?? "",
    expiration: s.expiration,
    viewersCount: s.viewerCount,
    repliesCount: s.replies,
    isOwner: true,
    hasViewed: true,
    viewerDetails: (s.viewerDetails ?? []).map((v) => ({
      userId: v.userId,
      userName: v.userName,
      profileImage: v.profileImage ?? null,
    })),
    replyDetails: (s.replyDetails ?? []).map((r) => ({
      userId: r.userId,
      userName: r.userName,
      message: r.message,
      createdAt: r.createdAt,
      profileImage: r.profileImage ?? null,
    })),
  };
}

/** Post type 4 creates story post and server auto-creates StoriesTable row with +24h expiration. */
export async function publishStory(input: { name: string; image: string; mediaType: "image" | "video" }): Promise<Story> {
  const formData = new FormData();
  const extension = input.mediaType === "video" ? "mp4" : "jpg";
  const fileName = `status_${Date.now()}.${extension}`;

  formData.append("content", "Story");
  formData.append("postType", "4");

  await appendLocalMediaAsMultipartFile(formData, input.image, fileName, input.mediaType);

  const token = await AuthStorage.getToken();
  const baseUrl = API_BASE_URL.endsWith("/") ? API_BASE_URL : `${API_BASE_URL}/`;
  const uploadUrl = `${baseUrl}Posts/with-media`;

  const response = await fetch(uploadUrl, {
    method: "POST",
    body: formData,
    headers: {
      Accept: "application/json",
      Authorization: token ? `Bearer ${token}` : "",
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Story upload failed (${response.status}): ${errorText}`);
  }

  const refreshed = await getFeedStories();
  return (
    refreshed.find((s) => s.isOwner && !s.pendingAdd) ?? {
      id: "story-you",
      name: input.name,
      image: input.image,
      mediaType: input.mediaType,
      pendingAdd: false,
      isOwner: true,
    }
  );
}

export async function updatePostLikeCount(postId: string, increment: boolean): Promise<number> {
  console.log(`[feedService] Updating like count: postId=${postId}, increment=${increment}`);
  const response = await ApiClient.patch<number>(`/Posts/${postId}/like?increment=${increment}`);
  return response.data;
}

/** DELETE /Posts/{id} — author only (backend enforced). */
export async function deletePost(postId: string): Promise<void> {
  const id = Number(postId);
  if (!Number.isFinite(id)) throw new Error("Invalid post");
  await ApiClient.delete(`/Posts/${id}`);
  await queryClient.invalidateQueries({ queryKey: ["feed", "posts"] });
}

const FEED_PAGE_SIZE = 25;

/** Feed home: always paged (server defaults take to 25 if omitted). */
export async function getFeedPosts(options?: { skip?: number; take?: number }): Promise<Post[]> {
  const skip = options?.skip ?? 0;
  const take = options?.take ?? FEED_PAGE_SIZE;
  const params: Record<string, number> = { skip, take };
  const response = await ApiClient.get<BackendPost[]>("/Posts", { params });
  const all = Array.isArray(response.data) ? response.data : [];
  const data = all
    .filter((p) => [1, 2, 3, 6, 7, 8].includes(p.postType))
    .sort(
      (a, b) => new Date(b.created).getTime() - new Date(a.created).getTime(),
    );
  const mapped = data.map(mapBackendPostToFeedPost);
  postsState = mapped;
  return mapped;
}

export const FEED_PAGE_DEFAULT = FEED_PAGE_SIZE;

function newClientPublishId(): string {
  const g = globalThis as { crypto?: { randomUUID?: () => string } };
  if (g.crypto?.randomUUID) return g.crypto.randomUUID();
  return `cpid-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export type PublishIntentKind = "post" | "reel" | "text" | "product" | "course" | "service";

export async function publishPost(input: {
  caption: string;
  mediaUri?: string;
  mediaType: "image" | "video";
  feedKind: "post" | "reel" | "text";
  location?: string;
  tags?: string;
  /** Product / course / service (maps to PostType 6–8) */
  intent?: PublishIntentKind;
  /** Required when intent is "course" (published course id). */
  courseListingId?: number;
  /** 0 public, 2 close friends (matches PostVisibility) */
  visibility?: number;
  /** 0–1 upload progress for multipart /with-media */
  onUploadProgress?: (ratio: number) => void;
}): Promise<Post> {
  const cleanCaption = input.caption.trim();
  const cleanTags = input.tags?.trim();
  const cleanLocation = input.location?.trim();
  const content = cleanCaption.length > 0 ? cleanCaption : input.feedKind === "reel" ? "New reel" : "New post";
  const clientPublishId = newClientPublishId();
  const visibility = input.visibility ?? 0;

  const backendPostType = (() => {
    if (input.intent === "product") return 6;
    if (input.intent === "service") return 7;
    if (input.intent === "course") return 8;
    if (input.feedKind === "reel") return 3;
    if (input.feedKind === "text") return 1;
    return 2;
  })();

  const courseListingId =
    input.intent === "course" && input.courseListingId != null && Number.isFinite(input.courseListingId)
      ? input.courseListingId
      : undefined;

  let newPostId: number | null = null;

  if (input.feedKind === "text" || !input.mediaUri) {
    const res = await ApiClient.post<number>("/Posts", {
      content,
      hashtags: cleanTags || null,
      location: cleanLocation || null,
      mediaUrl: null,
      postType: backendPostType,
      visibility,
      clientPublishId,
      isDraft: false,
      courseListingId: courseListingId ?? null,
    });
    const raw = res.data as unknown;
    newPostId = typeof raw === "number" ? raw : Number(raw);
  } else {
    const extension = input.mediaType === "video" ? "mp4" : "jpg";
    const fileName = `post_${Date.now()}.${extension}`;
    if (input.onUploadProgress) input.onUploadProgress(0.15);

    const mediaUrl =
      input.mediaType === "video"
        ? await uploadVideoFromUri(input.mediaUri, fileName, "posts")
        : await uploadImageFromUri(input.mediaUri, fileName, "posts");

    if (input.onUploadProgress) input.onUploadProgress(0.8);

    const res = await ApiClient.post<number>("/Posts", {
      content,
      hashtags: cleanTags || null,
      location: cleanLocation || null,
      mediaUrl,
      postType: backendPostType,
      visibility,
      clientPublishId,
      isDraft: false,
      courseListingId: courseListingId ?? null,
    });
    if (input.onUploadProgress) input.onUploadProgress(1);

    const raw = res.data as unknown;
    newPostId = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(newPostId)) {
      newPostId = null;
    }
  }

  await queryClient.invalidateQueries({ queryKey: ["feed", "posts"] });
  if (Number.isFinite(newPostId) && newPostId! > 0) {
    const one = await getPostById(String(newPostId));
    if (one) {
      return mapBackendPostToFeedPost(one);
    }
  }
  const refreshed = await getFeedPosts({ skip: 0, take: FEED_PAGE_SIZE });
  return refreshed[0] ?? mapBackendPostToFeedPost({
    id: Date.now(),
    userId: "me",
    userName: "you",
    content,
    hashtags: cleanTags || null,
    location: cleanLocation || null,
    mediaUrl: input.mediaUri ?? null,
    postType: backendPostType,
    created: new Date().toISOString(),
  });
}

export async function getPostById(postId: string): Promise<BackendPost | null> {
  const id = Number(postId);
  if (!Number.isFinite(id)) return null;
  try {
    const res = await ApiClient.get<BackendPost>(`/Posts/${id}`);
    return res.data;
  } catch {
    return null;
  }
}

export async function getDraftPosts(): Promise<Post[]> {
  const res = await ApiClient.get<BackendPost[]>("/Posts/drafts");
  const list = Array.isArray(res.data) ? res.data : [];
  return list.map(mapBackendPostToFeedPost);
}

export type LinkPreviewDto = {
  url: string;
  host: string;
  title: string | null;
  description: string | null;
  imageUrl: string | null;
};

export async function fetchLinkPreview(url: string): Promise<LinkPreviewDto> {
  const res = await ApiClient.get<LinkPreviewDto>("/LinkPreviews/preview", { params: { url } });
  return res.data;
}

/** POST /Posts/{id}/view — idempotent unique view per viewer. */
export async function recordPostView(postId: string): Promise<void> {
  const id = Number(postId);
  if (!Number.isFinite(id)) return;
  try {
    await ApiClient.post(`/Posts/${id}/view`, {});
  } catch {
    // non-fatal analytics
  }
}

export async function repostPost(postId: string): Promise<void> {
  const id = Number(postId);
  if (!Number.isFinite(id)) throw new Error("Invalid post");
  await ApiClient.post(`/Posts/${id}/repost`, {});
  await queryClient.invalidateQueries({ queryKey: ["feed", "posts"] });
}

export function parsePostContent(content: string): { text: string; location: string } {
  const lines = content.split(/\r?\n/);
  const locationLineIndex = lines.findIndex((line) => line.trim().startsWith("📍"));
  if (locationLineIndex < 0) {
    return { text: content.trim(), location: "" };
  }

  const locationLine = lines[locationLineIndex] ?? "";
  const location = locationLine.replace(/^📍\s*/, "").trim();
  const text = lines
    .filter((_, index) => index !== locationLineIndex)
    .join("\n")
    .trim();

  return { text, location };
}

export function composePostContent(text: string, location?: string): string {
  const trimmedText = text.trim();
  const trimmedLocation = (location ?? "").trim();

  if (trimmedText && trimmedLocation) return `${trimmedText}\n\n📍 ${trimmedLocation}`;
  if (trimmedLocation) return `📍 ${trimmedLocation}`;
  return trimmedText;
}

export async function updatePost(postId: string, input: { content: string; location?: string; hashtags?: string | null }): Promise<void> {
  const id = Number(postId);
  if (!Number.isFinite(id)) throw new Error("Invalid post");

  const content = input.content.trim();
  if (!content) throw new Error("Post content cannot be empty.");

  const hashtags = input.hashtags !== undefined ? (input.hashtags?.trim() || null) : undefined;

  await ApiClient.patch(`/Posts/${id}`, {
    id,
    content,
    location: (input.location ?? "").trim(),
    ...(hashtags !== undefined ? { hashtags: hashtags } : {}),
  });

  await queryClient.invalidateQueries({ queryKey: ["feed", "posts"] });

  postsState = postsState.map((post) =>
    post.id === postId
      ? {
          ...post,
          caption: buildPostCaption(content, hashtags !== undefined ? hashtags ?? undefined : post.hashtags),
          hashtags: hashtags !== undefined ? hashtags ?? undefined : post.hashtags,
          location: (input.location ?? "").trim() || undefined,
        }
      : post,
  );
}

function mapBackendPostToFeedPost(item: BackendPost): Post {
  const mediaType =
    item.postType === 1
      ? undefined
      : ((item.postType === 3 ? "video" : "image") as "image" | "video");
  const fallbackImage = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

  const sortedMedias = [...(item.medias ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const mediaItems =
    sortedMedias.length > 0
      ? sortedMedias.map((m) => ({
          url: m.mediaUrl,
          mediaType: (m.mediaKind === 2 ? "video" : "image") as "image" | "video",
          thumbnailUrl: m.thumbnailUrl ?? null,
        }))
      : undefined;

  const primaryUrl = mediaItems?.[0]?.url ?? item.mediaUrl ?? "";

  // Use location column directly.
  const parsed = parsePostContent(item.content || "");
  const location = item.location?.trim() || "";
  const hashtags = item.hashtags?.trim() || undefined;

  const primaryMediaType = mediaItems?.[0]?.mediaType ?? mediaType;

  return {
    id: String(item.id),
    authorUserId: item.userId,
    username: item.userName || "user",
    avatar: item.userProfileImage || fallbackImage,
    image: primaryUrl || fallbackImage,
    mediaItems,
    likes: `${item.likesCount ?? 0} likes`,
    likesCount: item.likesCount ?? 0,
    caption: buildPostCaption(parsed.text || item.content || "", hashtags),
    hashtags,
    location: location || undefined,
    commentsLabel: "View comments",
    timeLabel: formatRelative(item.created),
    imageRatio: item.postType === 3 ? "nineBySixteen" : "square",
    mediaType: primaryMediaType,
    feedKind: item.postType === 3 ? "reel" : "post",
    commentCount: typeof item.commentCount === "number" ? item.commentCount : 0,
    sharesCount: typeof item.shareCount === "number" ? item.shareCount : 0,
    repostsCount: typeof item.repostCount === "number" ? item.repostCount : 0,
    viewCount: typeof item.viewCount === "number" ? item.viewCount : undefined,
    postType: item.postType,
    courseSummary: item.course
      ? {
          id: item.course.id,
          title: item.course.title,
          thumbnailUrl: item.course.thumbnailUrl ?? null,
          isFree: item.course.isFree,
          price: item.course.price,
        }
      : undefined,
  };
}

function buildPostCaption(content: string, hashtags?: string): string {
  const cleanContent = content.trim();
  const cleanHashtags = hashtags?.trim();
  if (cleanContent && cleanHashtags) return `${cleanContent}\n\n${cleanHashtags}`;
  if (cleanHashtags) return cleanHashtags;
  return cleanContent;
}

function formatRelative(iso: string): string {
  const created = new Date(iso).getTime();
  const diffMs = Date.now() - created;
  const diffMin = Math.max(1, Math.floor(diffMs / 60000));
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d`;
}
