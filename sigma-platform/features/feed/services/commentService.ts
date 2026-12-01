import ApiClient from "../../../services/ApiClient";
import type { EngagementComment } from "../../engagement/types/engagement.types";

export type ApiComment = {
  id: number;
  postId: number;
  userId: string;
  userName: string;
  body: string;
  created: string;
  isRemoved: boolean;
  likesCount?: number;
  likedByCurrentUser?: boolean;
};

function formatCommentTime(iso: string): string {
  const created = new Date(iso).getTime();
  const diffMs = Date.now() - created;
  const diffMin = Math.max(1, Math.floor(diffMs / 60000));
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d`;
}

export function mapApiCommentToEngagement(c: ApiComment): EngagementComment {
  const count = typeof c.likesCount === "number" ? c.likesCount : 0;
  return {
    id: String(c.id),
    user: c.userName || c.userId,
    text: c.body,
    time: formatCommentTime(c.created),
    likes: String(count),
    likesCount: count,
    liked: false,
    repliesCount: 0,
  };
}

export async function fetchCommentsForPost(postId: string): Promise<EngagementComment[]> {
  const id = Number(postId);
  if (!Number.isFinite(id)) return [];
  const res = await ApiClient.get<ApiComment[]>(`/Comments/post/${id}`);
  const list = Array.isArray(res.data) ? res.data : [];
  return list.filter((c) => !c.isRemoved).map(mapApiCommentToEngagement);
}

export async function createComment(postId: string, body: string): Promise<EngagementComment> {
  const id = Number(postId);
  if (!Number.isFinite(id)) throw new Error("Invalid post");
  const res = await ApiClient.post<ApiComment>("/Comments", { postId: id, body: body.trim() });
  return mapApiCommentToEngagement(res.data);
}

export async function removeComment(commentId: string): Promise<void> {
  const id = Number(commentId);
  if (!Number.isFinite(id)) return;
  await ApiClient.delete(`/Comments/${id}`);
}

export type CommentLikeState = { likesCount: number; liked: boolean };

/** PATCH `/Comments/{id}/like` — toggles the current user's like (like-only). */
export async function toggleCommentLike(commentId: string): Promise<CommentLikeState> {
  const id = Number(commentId);
  if (!Number.isFinite(id)) throw new Error("Invalid comment");
  const res = await ApiClient.patch<CommentLikeState>(`/Comments/${id}/like`);
  return res.data;
}

/** PATCH `/Comments/{id}` — author-only; updates body text. */
export async function patchComment(commentId: string, body: string): Promise<void> {
  const id = Number(commentId);
  if (!Number.isFinite(id)) throw new Error("Invalid comment");
  await ApiClient.patch(`/Comments/${id}`, { id, body: body.trim() });
}
