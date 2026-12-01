import type { SharePostPayload } from "../types/share.types";

export const POST_SHARE_PREFIX = "[POST_SHARE]";
export const STORY_REPLY_PREFIX = "[STORY_REPLY]";

/** Data rendered as the IG-style shared post card in chat. */
export type SharedPostCardData = {
  postId: string;
  contentType: "post" | "reel";
  username: string;
  avatarUrl?: string;
  verified?: boolean;
  imageUrl?: string;
  mediaType?: "image" | "video";
  caption: string;
};

export type StoryReplyCardData = {
  replierName: string;
  storyCaption?: string;
  storyMediaUrl?: string;
  replyText: string;
};

type WireV1 = {
  v: 1;
  id: string;
  t: "p" | "r";
  u: string;
  a: string;
  vv: number;
  m: string;
  mt: "i" | "v";
  c: string;
};

type StoryReplyWireV1 = {
  v: 1;
  t: "status";
  u: string;
  c: string;
  m: string;
  r: string;
};

/** Single-line body for Ejabberd / chat transport. */
export function buildPostShareWire(payload: SharePostPayload): string {
  const data: WireV1 = {
    v: 1,
    id: payload.postId,
    t: payload.contentType === "reel" ? "r" : "p",
    u: (payload.authorUsername ?? "").slice(0, 200),
    a: (payload.authorAvatarUrl ?? "").slice(0, 2000),
    vv: payload.authorVerified ? 1 : 0,
    m: (payload.mediaUrl ?? "").slice(0, 2000),
    mt: payload.mediaType === "video" ? "v" : "i",
    c: (payload.caption ?? "").slice(0, 2000),
  };
  return POST_SHARE_PREFIX + JSON.stringify(data);
}

export function parsePostShareWire(body: string): SharedPostCardData | null {
  if (!body.startsWith(POST_SHARE_PREFIX)) return null;
  try {
    const json = JSON.parse(body.slice(POST_SHARE_PREFIX.length)) as WireV1;
    if (json.v !== 1 || !json.id) return null;
    return {
      postId: String(json.id),
      contentType: json.t === "r" ? "reel" : "post",
      username: json.u ?? "",
      avatarUrl: json.a || undefined,
      verified: json.vv === 1,
      imageUrl: json.m || undefined,
      mediaType: json.mt === "v" ? "video" : "image",
      caption: json.c ?? "",
    };
  } catch {
    return null;
  }
}

export function parseStoryReplyWire(body: string): StoryReplyCardData | null {
  if (!body.startsWith(STORY_REPLY_PREFIX)) return null;
  try {
    const json = JSON.parse(body.slice(STORY_REPLY_PREFIX.length)) as StoryReplyWireV1;
    if (json.v !== 1 || json.t !== "status" || !json.r) return null;
    return {
      replierName: (json.u ?? "").trim() || "User",
      storyCaption: (json.c ?? "").trim() || undefined,
      storyMediaUrl: (json.m ?? "").trim() || undefined,
      replyText: (json.r ?? "").trim(),
    };
  } catch {
    return null;
  }
}

export const CHAT_IMAGE_PREFIX = "[IMAGE]";

/** Normalize stored / incoming chat body for UI + storage fields. */
export function parseChatMessageBody(
  body: string,
  legacyImageUrl?: string,
): { text: string; imageUrl?: string; postShare?: SharedPostCardData; storyReply?: StoryReplyCardData } {
  const postShare = parsePostShareWire(body);
  if (postShare) return { text: "Shared post", postShare };

  const storyReply = parseStoryReplyWire(body);
  if (storyReply) return { text: storyReply.replyText, storyReply };

  if (body.startsWith(CHAT_IMAGE_PREFIX)) {
    const url = body.slice(CHAT_IMAGE_PREFIX.length).trim();
    return { text: "📷 Image", imageUrl: url };
  }

  return { text: body, imageUrl: legacyImageUrl };
}
