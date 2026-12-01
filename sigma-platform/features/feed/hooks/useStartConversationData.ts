import { useEffect, useMemo, useState } from "react";
import { getFollowingContacts, getSuggestedContacts } from "../services/chatService";
import type { StartConversationContact } from "../types/feed.types";

export function useStartConversationData() {
  const [query, setQuery] = useState("");
  const [suggested, setSuggested] = useState<StartConversationContact[]>([]);
  const [following, setFollowing] = useState<StartConversationContact[]>([]);

  useEffect(() => {
    void (async () => {
      const [suggestedData, followingData] = await Promise.all([getSuggestedContacts(), getFollowingContacts()]);
      setSuggested(suggestedData);
      setFollowing(followingData);
    })();
  }, []);

  const filteredSuggested = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return suggested;
    return suggested.filter((item) => item.name.toLowerCase().includes(normalized) || item.username.toLowerCase().includes(normalized));
  }, [query, suggested]);

  const filteredFollowing = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return following;
    return following.filter((item) => item.name.toLowerCase().includes(normalized) || item.username.toLowerCase().includes(normalized));
  }, [query, following]);

  return { query, setQuery, suggested: filteredSuggested, following: filteredFollowing };
}
