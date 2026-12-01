import { useCallback, useEffect, useRef, useState } from "react";
import type { EngagementComment } from "../../engagement/types/engagement.types";
import { clearCommentDraft } from "../utils/commentDraftStorage";
import {
  createComment,
  fetchCommentsForPost,
  toggleCommentLike as requestToggleCommentLike,
} from "../services/commentService";

function asValidNumericId(value: string | null): string | null {
  if (!value) return null;
  const id = Number(value);
  if (!Number.isFinite(id) || id <= 0) return null;
  return String(Math.trunc(id));
}

export function useCommentsSheet(postId: string | null) {
  const numericContentId = asValidNumericId(postId);
  const [comments, setComments] = useState<EngagementComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [likePendingIds, setLikePendingIds] = useState<Record<string, boolean>>({});
  const commentsRef = useRef<EngagementComment[]>([]);
  commentsRef.current = comments;

  const load = useCallback(async () => {
    if (!numericContentId) {
      setComments([]);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchCommentsForPost(numericContentId);
      setComments(list);
    } catch {
      setError("Failed to load comments");
    } finally {
      setLoading(false);
    }
  }, [numericContentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const submitComment = useCallback(
    async (text: string) => {
      if (!numericContentId || submitting) return;
      const trimmed = text.trim();
      if (!trimmed) return;
      setSubmitting(true);
      try {
        const created = await createComment(numericContentId, trimmed);
        await clearCommentDraft(numericContentId);
        setComments((prev) => (prev.some((c) => c.id === created.id) ? prev : [...prev, created]));
      } finally {
        setSubmitting(false);
      }
    },
    [numericContentId, submitting],
  );

  const toggleCommentLike = useCallback(async (commentId: string) => {
    if (likePendingIds[commentId]) return;
    const snapshot = commentsRef.current.find((c) => c.id === commentId);
    if (!snapshot) return;
    const rb = { liked: Boolean(snapshot.liked), likesCount: snapshot.likesCount ?? 0 };
    const nextLiked = !rb.liked;
    const optimisticCount = Math.max(0, rb.likesCount + (nextLiked ? 1 : -1));
    setLikePendingIds((prev) => ({ ...prev, [commentId]: true }));
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? { ...c, liked: nextLiked, likesCount: optimisticCount, likes: String(optimisticCount) }
          : c,
      ),
    );
    try {
      const { likesCount, liked } = await requestToggleCommentLike(commentId);
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId ? { ...c, liked, likesCount, likes: String(likesCount) } : c,
        ),
      );
    } catch {
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, liked: rb.liked, likesCount: rb.likesCount, likes: String(rb.likesCount) }
            : c,
        ),
      );
    } finally {
      setLikePendingIds((prev) => {
        const next = { ...prev };
        delete next[commentId];
        return next;
      });
    }
  }, [likePendingIds]);

  return { comments, loading, submitting, error, refresh: load, submitComment, toggleCommentLike };
}
