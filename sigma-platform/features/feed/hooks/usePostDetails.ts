import { useEffect, useState } from "react";
import { getFeedPosts } from "../services/feedService";
import type { Post } from "../types/feed.types";

export function usePostDetails(postId: string) {
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const posts = await getFeedPosts();
        const found = posts.find((p) => p.id === postId);
        setPost(found || null);
      } catch {
      } finally {
        setLoading(false);
      }
    })();
  }, [postId]);

  return { post, loading };
}
