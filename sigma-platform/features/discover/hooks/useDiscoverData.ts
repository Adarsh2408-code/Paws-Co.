import { useEffect, useState } from "react";
import { getDiscoverChips, getDiscoverItems } from "../services/discoverService";
import type { DiscoverChip, DiscoverItem } from "../types/discover.types";
import { getFeedPosts } from "../../feed/services/feedService";
import type { Post } from "../../feed/types/feed.types";

export function useDiscoverData() {
  const [chips, setChips] = useState<DiscoverChip[]>([]);
  const [items, setItems] = useState<DiscoverItem[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const [chipData, itemData, postData] = await Promise.all([
          getDiscoverChips(),
          getDiscoverItems(),
          getFeedPosts(),
        ]);
        setChips(chipData);
        setItems(itemData);
        setPosts(
          postData.filter(
            (post) =>
              (post.feedKind === "post" || post.feedKind === "reel") &&
              !!post.mediaType,
          ),
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return { chips, items, posts, loading };
}
