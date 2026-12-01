import type { Post } from "./feed.types";
import type { ReelItem } from "../../reels/types/reels.types";

/** Payload when sharing feed content to another user’s DM. */
export type SharePostPayload = {
  contentType: "post" | "reel";
  postId: string;
  authorUserId?: string;
  caption: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
  authorUsername?: string;
  authorAvatarUrl?: string;
  /** Shown as blue check on shared card when true */
  authorVerified?: boolean;
};

export function postToSharePayload(post: Post): SharePostPayload {
  return {
    contentType: post.feedKind === "reel" ? "reel" : "post",
    postId: post.id,
    authorUserId: post.authorUserId,
    caption: post.caption ?? "",
    mediaUrl: post.image,
    mediaType: post.mediaType ?? "image",
    authorUsername: post.username,
    authorAvatarUrl: post.avatar,
  };
}

export function reelToSharePayload(reel: ReelItem): SharePostPayload {
  return {
    contentType: "reel",
    postId: reel.id,
    caption: reel.caption ?? "",
    mediaUrl: reel.media,
    mediaType: "video",
    authorUsername: reel.username,
    authorAvatarUrl: reel.avatar,
  };
}
