import { useEffect, useMemo, useState } from "react";
import { shareActions, shareContacts } from "../data/share.data";
import type { ShareContact } from "../types/feed.types";
import EjabberdChatService from "../../../services/EjabberdChatService";
import { useAuth } from "../../../navigation/AuthContext";

export function useShareContacts() {
  const { user } = useAuth();
  const myProfileId = user ? String((user as { profileId?: number }).profileId ?? "") : "";
  const [contacts, setContacts] = useState<ShareContact[]>(shareContacts);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const registered = await EjabberdChatService.getRegisteredUsers();
        const mapped: ShareContact[] = registered
          .filter((username) => username !== myProfileId)
          .map((username) => ({
            id: username,
            name: `User ${username}`,
            handle: `@${username}`,
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=0D8ABC&color=fff`,
            online: false,
          }));
        if (mounted) {
          setContacts(mapped.length > 0 ? mapped : shareContacts);
        }
      } catch {
        if (mounted) setContacts(shareContacts);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [myProfileId]);

  return useMemo(() => ({ contacts, actions: shareActions }), [contacts]);
}
