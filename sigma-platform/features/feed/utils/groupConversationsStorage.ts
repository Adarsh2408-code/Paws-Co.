import { Platform } from "react-native";

const KEY_PREFIX = "group_conversations_";
const MAX_GROUPS = 200;

export type StoredGroupConversation = {
  roomId: string;
  groupName: string;
  memberIds: string[];
  updatedAt: number;
};

type AsyncStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

function getKey(myProfileId: string): string {
  return `${KEY_PREFIX}${myProfileId}`;
}

async function getStorage(): Promise<AsyncStore> {
  if (Platform.OS === "web") {
    return {
      getItem: async (key) => localStorage.getItem(key),
      setItem: async (key, value) => localStorage.setItem(key, value),
    };
  }
  const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
  return {
    getItem: (key) => AsyncStorage.getItem(key),
    setItem: (key, value) => AsyncStorage.setItem(key, value),
  };
}

export async function loadGroupConversations(myProfileId: string): Promise<StoredGroupConversation[]> {
  if (!myProfileId) return [];
  try {
    const storage = await getStorage();
    const raw = await storage.getItem(getKey(myProfileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredGroupConversation[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.roomId === "string" && item.roomId.length > 0)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (e) {
    console.warn("[groupConversationsStorage] load", e);
    return [];
  }
}

export async function upsertGroupConversation(
  myProfileId: string,
  group: Pick<StoredGroupConversation, "roomId" | "groupName" | "memberIds"> & { updatedAt?: number },
): Promise<void> {
  if (!myProfileId || !group.roomId) return;
  try {
    const existing = await loadGroupConversations(myProfileId);
    const idx = existing.findIndex((item) => item.roomId === group.roomId);
    const mergedMemberIds = Array.from(
      new Set([...(existing[idx]?.memberIds ?? []), ...(group.memberIds ?? [])].filter(Boolean)),
    );
    const next: StoredGroupConversation = {
      roomId: group.roomId,
      groupName: group.groupName?.trim() || existing[idx]?.groupName || group.roomId,
      memberIds: mergedMemberIds,
      updatedAt: group.updatedAt ?? Date.now(),
    };
    const updated = idx >= 0 ? [...existing.slice(0, idx), next, ...existing.slice(idx + 1)] : [...existing, next];
    updated.sort((a, b) => b.updatedAt - a.updatedAt);
    const trimmed = updated.slice(0, MAX_GROUPS);
    const storage = await getStorage();
    await storage.setItem(getKey(myProfileId), JSON.stringify(trimmed));
  } catch (e) {
    console.warn("[groupConversationsStorage] upsert", e);
  }
}

export async function removeGroupConversation(myProfileId: string, roomId: string): Promise<void> {
  if (!myProfileId || !roomId) return;
  try {
    const existing = await loadGroupConversations(myProfileId);
    const updated = existing.filter((item) => item.roomId !== roomId);
    const storage = await getStorage();
    await storage.setItem(getKey(myProfileId), JSON.stringify(updated));
  } catch (e) {
    console.warn("[groupConversationsStorage] remove", e);
  }
}
