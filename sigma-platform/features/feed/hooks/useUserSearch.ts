/**
 * useUserSearch
 * Searches users via GET /api/UserDetails/search.
 * Default mode requires min 2 chars; mention mode can seed suggestions on "@".
 * Each user's profileId is used as their Ejabberd username/chatId.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ApiClient from "../../../services/ApiClient";
import { useAuth } from "../../../navigation/AuthContext";
import EjabberdChatService from "../../../services/EjabberdChatService";

export interface UserProfile {
  profileId: number; // Ejabberd username (used as chatId)
  id: string; // ASP.NET Identity userId (GUID)
  userName: string;
  fullName: string;
  email?: string;
  bio?: string;
  country?: string;
  profileImage?: string | null;
}

function mapUser(u: Record<string, unknown>): UserProfile | null {
  const profileId = (u.profileId ?? u.ProfileId) as number | undefined;
  const id = (u.id ?? u.userId ?? u.UserId ?? "") as string;
  if (profileId == null || Number.isNaN(Number(profileId)) || !id) return null;
  return {
    profileId: typeof profileId === "number" ? profileId : Number(profileId),
    id,
    userName: (u.userName ?? u.UserName ?? "") as string,
    fullName: (u.fullName ?? u.FullName ?? "") as string,
    email: u.email as string | undefined,
    bio: u.bio as string | undefined,
    country: u.country as string | undefined,
    profileImage: (u.profileImage ?? u.ProfileImage ?? null) as string | null,
  };
}

const SEARCH_DEBOUNCE_MS = 350;

type UseUserSearchOptions = {
  prefillAllOnEmpty?: boolean;
  seedOnEmptyQuery?: boolean;
};

export function useUserSearch(options: UseUserSearchOptions = {}) {
  const { prefillAllOnEmpty = false } = options;
  const { seedOnEmptyQuery = false } = options;
  const { user } = useAuth();
  const myProfileId = user ? (user as { profileId?: number }).profileId : null;

  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!prefillAllOnEmpty) return;
    let mounted = true;

    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const registeredUsers = await EjabberdChatService.getRegisteredUsers();

        const data: UserProfile[] = registeredUsers
          .map((username) => String(username).trim())
          .filter((username) => username.length > 0)
          .map((username) => {
            const profileId = Number(username);
            if (!Number.isFinite(profileId)) return null;
            return {
              profileId,
              id: `ej-${username}`,
              userName: username,
              fullName: username,
              profileImage: null,
            } as UserProfile;
          })
          .filter((u): u is UserProfile => !!u && u.profileId !== myProfileId);

        if (mounted) {
          setAllUsers(data);
          setError(null);
        }
      } catch (e: unknown) {
        if (mounted) {
          // Do not block the screen for prefill failures.
          setError(null);
          setAllUsers([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [prefillAllOnEmpty, myProfileId]);

  useEffect(() => {
    const q = query.trim();
    if (prefillAllOnEmpty && q.length < 2) {
      setLoading(false);
      setError(null);
      return;
    }

    if (seedOnEmptyQuery && q.length === 0) {
      setLoading(true);
      setError(null);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        try {
          const response = await ApiClient.get("/UserDetails/search", {
            params: { query: "", includeSeedResults: true },
          });
          const raw = Array.isArray(response.data) ? response.data : [];
          const data: UserProfile[] = [];
          for (const row of raw) {
            const m = mapUser(row as Record<string, unknown>);
            if (m && m.profileId !== myProfileId && m.id) data.push(m);
          }
          setAllUsers(data);
        } catch (e: unknown) {
          const err = e as { message?: string };
          setError(err.message ?? "Failed to load users");
          setAllUsers([]);
        } finally {
          setLoading(false);
        }
      }, SEARCH_DEBOUNCE_MS);

      return () => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
      };
    }

    if (seedOnEmptyQuery && q.length === 1) {
      setLoading(false);
      setError(null);
      return;
    }

    if (q.length < 2) {
      setAllUsers([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      try {
        const response = await ApiClient.get("/UserDetails/search", {
          params: { query: q },
        });
        const raw = Array.isArray(response.data) ? response.data : [];
        const data: UserProfile[] = [];
        for (const row of raw) {
          const m = mapUser(row as Record<string, unknown>);
          if (m && m.profileId !== myProfileId && m.id) data.push(m);
        }
        setAllUsers(data);
      } catch (e: unknown) {
        const err = e as { message?: string };
        setError(err.message ?? "Failed to load users");
        setAllUsers([]);
      } finally {
        setLoading(false);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, myProfileId, prefillAllOnEmpty, seedOnEmptyQuery]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (prefillAllOnEmpty) {
      if (!q) return allUsers;
      return allUsers.filter(
        (u) =>
          u.userName.toLowerCase().includes(q) ||
          u.fullName.toLowerCase().includes(q),
      );
    }
    if (seedOnEmptyQuery) {
      if (!q) return allUsers;
      if (q.length === 1) {
        return allUsers.filter(
          (u) =>
            u.userName.toLowerCase().includes(q) ||
            u.fullName.toLowerCase().includes(q),
        );
      }
    }
    if (q.length < 2) return [];
    return allUsers.filter(
      (u) =>
        u.userName.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q),
    );
  }, [allUsers, query, prefillAllOnEmpty, seedOnEmptyQuery]);

  const findUserByUserName = useCallback(
    async (userName: string) => {
      const target = userName.trim().toLowerCase();
      if (target.length < 2) return null;
      try {
        const response = await ApiClient.get("/UserDetails/search", {
          params: { query: userName.trim() },
        });
        const raw = Array.isArray(response.data) ? response.data : [];
        for (const row of raw) {
          const m = mapUser(row as Record<string, unknown>);
          if (m && m.userName.trim().toLowerCase() === target) return m;
        }
      } catch {
        /* ignore */
      }
      return null;
    },
    [],
  );

  return { users: filtered, allUsers, query, setQuery, loading, error, findUserByUserName };
}
