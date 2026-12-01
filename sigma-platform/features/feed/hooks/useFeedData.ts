import { useCallback } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { FEED_PAGE_DEFAULT, getFeedPosts, getFeedStories } from "../services/feedService";
import type { Post, Story } from "../types/feed.types";
import { queryClient } from "../../../utils/queryClient";

export function useFeedData() {
  const storiesQuery = useQuery({
    queryKey: ["feed", "stories"],
    queryFn: getFeedStories,
  });

  const postsQuery = useInfiniteQuery({
    queryKey: ["feed", "posts"],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => getFeedPosts({ skip: pageParam, take: FEED_PAGE_DEFAULT }),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.length < FEED_PAGE_DEFAULT) return undefined;
      return allPages.reduce((sum, p) => sum + p.length, 0);
    },
  });

  const posts: Post[] = (postsQuery.data?.pages ?? []).flat();

  const refresh = useCallback(async () => {
    await Promise.all([storiesQuery.refetch(), postsQuery.refetch()]);
  }, [storiesQuery, postsQuery]);

  const loadMore = useCallback(async () => {
    if (!postsQuery.hasNextPage || postsQuery.isFetchingNextPage) return;
    await postsQuery.fetchNextPage();
  }, [postsQuery]);

  const removePost = useCallback((postId: string) => {
    queryClient.setQueryData(["feed", "posts"], (old: unknown) => {
      const o = old as { pages?: Post[][] } | undefined;
      if (!o?.pages?.length) return old;
      return {
        ...o,
        pages: o.pages.map((page) => page.filter((p) => p.id !== postId)),
      };
    });
  }, []);

  return {
    stories: storiesQuery.data ?? [],
    posts,
    refresh,
    loadMore,
    removePost,
    loading: storiesQuery.isLoading || postsQuery.isLoading,
    loadingMore: postsQuery.isFetchingNextPage,
    hasMore: Boolean(postsQuery.hasNextPage),
    error: (storiesQuery.error ?? postsQuery.error) instanceof Error
      ? (storiesQuery.error ?? postsQuery.error)?.message ?? null
      : null,
  };
}
