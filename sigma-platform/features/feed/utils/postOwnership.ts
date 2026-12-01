import type { AuthUser } from "../../auth/types/auth.types";
import type { Post } from "../types/feed.types";
import type { ReelItem } from "../../reels/types/reels.types";

/** Match ASP.NET Identity user id to post author, with username fallback. */
export function isCurrentUserPostAuthor(user: AuthUser | null, post: Pick<Post, "authorUserId" | "username">): boolean {
  if (!user) return false;
  if (post.authorUserId && user.id === post.authorUserId) return true;
  const u = (user.userName || user.username || "").replace(/^@/, "").trim().toLowerCase();
  const p = (post.username || "").replace(/^@/, "").trim().toLowerCase();
  return u.length > 0 && p.length > 0 && u === p;
}

export function isCurrentUserReelAuthor(user: AuthUser | null, reel: Pick<ReelItem, "authorUserId" | "username">): boolean {
  if (!user) return false;
  if (reel.authorUserId && user.id === reel.authorUserId) return true;
  const u = (user.userName || user.username || "").replace(/^@/, "").trim().toLowerCase();
  const r = (reel.username || "").replace(/^@/, "").trim().toLowerCase();
  return u.length > 0 && r.length > 0 && u === r;
}
