import { useCallback, useEffect, useState } from "react";
import { getReels } from "../services/reelsService";
import type { ReelItem } from "../types/reels.types";

export function useReelsData() {
  const [items, setItems] = useState<ReelItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await getReels();
      setItems(data);
    } catch (error) {
      console.error("Failed to fetch reels:", error);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const removeReel = useCallback((reelId: string) => {
    setItems((prev) => prev.filter((r) => r.id !== reelId));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { items, refreshing, refresh, removeReel };
}
