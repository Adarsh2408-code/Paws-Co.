/**
 * ChatStorage
 * Persists chat message history locally per conversation.
 * - On web: localStorage
 * - On native: WatermelonDB (SQLite) via chatMessageRepository
 */
import { Platform } from "react-native";
import type { StoredMessage } from "./chatMessageTypes";
import { getChatKey } from "./chatStorageKey";
import type * as SigmaDatabaseModule from "../db/sigmaDatabase.native";

export type { StoredMessage } from "./chatMessageTypes";

const MAX_MESSAGES_PER_CHAT = 500;

type AsyncStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  getAllKeys?: () => Promise<readonly string[]>;
};

async function getWebOrLegacyStorage(): Promise<AsyncStore> {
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
    getAllKeys: () => AsyncStorage.getAllKeys(),
  };
}

function useWatermelonOnNative(): boolean {
  return Platform.OS !== "web";
}

function getDb() {
  // Metro resolves `sigmaDatabase.web` vs `sigmaDatabase.native` so web never loads the SQLite adapter.
  const { getSigmaDatabase } = require("../db/sigmaDatabase") as typeof SigmaDatabaseModule;
  return getSigmaDatabase();
}

function getRepo() {
  return require("../db/chatMessageRepository").chatMessageRepository as typeof import("../db/chatMessageRepository").chatMessageRepository;
}

/** AsyncStorage/localStorage only; avoids re-entering Watermelon after a failed write. */
async function legacySaveJson(myId: string, recipientId: string, messages: StoredMessage[]) {
  const storage = await getWebOrLegacyStorage();
  const key = getChatKey(myId, recipientId);
  const trimmed = messages.slice(-MAX_MESSAGES_PER_CHAT);
  await storage.setItem(key, JSON.stringify(trimmed));
}

export const ChatStorage = {
  async loadMessages(myId: string, recipientId: string): Promise<StoredMessage[]> {
    if (useWatermelonOnNative()) {
      try {
        return await getRepo().loadMessages(getDb(), myId, recipientId);
      } catch (e) {
        console.warn("[ChatStorage] Watermelon load failed, falling back to legacy:", e);
        return ChatStorage.legacyLoadMessages(myId, recipientId);
      }
    }
    try {
      const storage = await getWebOrLegacyStorage();
      const key = getChatKey(myId, recipientId);
      const raw = await storage.getItem(key);
      if (!raw) return [];
      return JSON.parse(raw) as StoredMessage[];
    } catch (e) {
      console.warn("[ChatStorage] Failed to load messages:", e);
      return [];
    }
  },

  async legacyLoadMessages(myId: string, recipientId: string): Promise<StoredMessage[]> {
    const storage = await getWebOrLegacyStorage();
    const key = getChatKey(myId, recipientId);
    const raw = await storage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw) as StoredMessage[];
  },

  async saveMessages(myId: string, recipientId: string, messages: StoredMessage[]): Promise<void> {
    if (useWatermelonOnNative()) {
      try {
        const trimmed = messages.slice(-MAX_MESSAGES_PER_CHAT);
        await getRepo().saveMessages(getDb(), myId, recipientId, trimmed);
        return;
      } catch (e) {
        console.warn("[ChatStorage] Watermelon save failed, using legacy:", e);
      }
    }
    try {
      const storage = await getWebOrLegacyStorage();
      const key = getChatKey(myId, recipientId);
      const trimmed = messages.slice(-MAX_MESSAGES_PER_CHAT);
      await storage.setItem(key, JSON.stringify(trimmed));
    } catch (e) {
      console.warn("[ChatStorage] Failed to save messages:", e);
    }
  },

  async appendMessage(myId: string, recipientId: string, message: StoredMessage): Promise<void> {
    if (useWatermelonOnNative()) {
      try {
        await getRepo().appendMessage(getDb(), myId, recipientId, message);
        return;
      } catch (e) {
        console.warn("[ChatStorage] Watermelon append failed, using legacy:", e);
        const existing = await ChatStorage.legacyLoadMessages(myId, recipientId);
        if (existing.some((m) => m.id === message.id)) return;
        await legacySaveJson(myId, recipientId, [...existing, message]);
        return;
      }
    }
    const existing = await ChatStorage.legacyLoadMessages(myId, recipientId);
    if (existing.some((m) => m.id === message.id)) return;
    const updated = [...existing, message];
    await legacySaveJson(myId, recipientId, updated);
  },

  async updateMessageStatus(
    myId: string,
    recipientId: string,
    messageId: string,
    status: StoredMessage["status"],
  ): Promise<void> {
    if (useWatermelonOnNative()) {
      try {
        if (status) await getRepo().updateMessageStatus(getDb(), myId, recipientId, messageId, status);
        return;
      } catch (e) {
        console.warn("[ChatStorage] Watermelon updateStatus failed, using legacy:", e);
        const existing = await ChatStorage.legacyLoadMessages(myId, recipientId);
        const updated = existing.map((m) => (m.id === messageId ? { ...m, status } : m));
        await legacySaveJson(myId, recipientId, updated);
        return;
      }
    }
    const existing = await ChatStorage.legacyLoadMessages(myId, recipientId);
    const updated = existing.map((m) => (m.id === messageId ? { ...m, status } : m));
    await legacySaveJson(myId, recipientId, updated);
  },

  async markAllOutgoingAsSeen(myId: string, recipientId: string): Promise<void> {
    if (useWatermelonOnNative()) {
      try {
        await getRepo().markAllOutgoingAsSeen(getDb(), myId, recipientId);
        return;
      } catch (e) {
        console.warn("[ChatStorage] Watermelon markAllOutgoingAsSeen failed, using legacy:", e);
        const existing = await ChatStorage.legacyLoadMessages(myId, recipientId);
        const updated = existing.map((m) =>
          m.type === "sent" && m.status !== "failed" ? { ...m, status: "seen" as const } : m,
        );
        await legacySaveJson(myId, recipientId, updated);
        return;
      }
    }
    const existing = await ChatStorage.legacyLoadMessages(myId, recipientId);
    const updated = existing.map((m) =>
      m.type === "sent" && m.status !== "failed" ? { ...m, status: "seen" as const } : m,
    );
    await legacySaveJson(myId, recipientId, updated);
  },

  async deleteMessage(myId: string, recipientId: string, messageId: string): Promise<void> {
    if (useWatermelonOnNative()) {
      try {
        await getRepo().deleteMessage(getDb(), myId, recipientId, messageId);
        return;
      } catch (e) {
        console.warn("[ChatStorage] Watermelon deleteMessage failed, using legacy:", e);
      }
    }
    const existing = await ChatStorage.legacyLoadMessages(myId, recipientId);
    const updated = existing.filter((m) => m.id !== messageId);
    await legacySaveJson(myId, recipientId, updated);
  },

  async clearConversation(myId: string, recipientId: string): Promise<void> {
    if (useWatermelonOnNative()) {
      try {
        await getRepo().clearConversation(getDb(), myId, recipientId);
        return;
      } catch (e) {
        console.warn("[ChatStorage] Watermelon clear failed, using legacy:", e);
      }
    }
    try {
      const storage = await getWebOrLegacyStorage();
      const key = getChatKey(myId, recipientId);
      await storage.setItem(key, JSON.stringify([]));
    } catch (e) {
      console.warn("[ChatStorage] Failed to clear conversation:", e);
    }
  },

  async getAllConversations(myId: string): Promise<{ recipientId: string; lastMessage: StoredMessage }[]> {
    if (useWatermelonOnNative()) {
      try {
        return await getRepo().getAllConversations(getDb(), myId);
      } catch (e) {
        console.warn("[ChatStorage] Watermelon getAllConversations failed, using legacy:", e);
        return ChatStorage.legacyGetAllConversations(myId);
      }
    }
    return ChatStorage.legacyGetAllConversations(myId);
  },

  async legacyGetAllConversations(myId: string): Promise<{ recipientId: string; lastMessage: StoredMessage }[]> {
    try {
      const prefix = `chat_history_${myId}_`;
      const allConversations: { recipientId: string; lastMessage: StoredMessage }[] = [];

      if (Platform.OS === "web") {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith(prefix)) {
            const recipientId = key.replace(prefix, "");
            const raw = localStorage.getItem(key);
            if (raw) {
              const msgs = JSON.parse(raw) as StoredMessage[];
              if (msgs.length > 0) {
                allConversations.push({
                  recipientId,
                  lastMessage: msgs[msgs.length - 1],
                });
              }
            }
          }
        }
      } else {
        const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
        const keys = await AsyncStorage.getAllKeys();
        const chatKeys = keys.filter((k) => k.startsWith(prefix));
        const pairs = await AsyncStorage.multiGet(chatKeys);

        for (const [key, value] of pairs) {
          if (value) {
            const recipientId = key.replace(prefix, "");
            const msgs = JSON.parse(value) as StoredMessage[];
            if (msgs.length > 0) {
              allConversations.push({
                recipientId,
                lastMessage: msgs[msgs.length - 1],
              });
            }
          }
        }
      }

      return allConversations.sort((a, b) => b.lastMessage.timestamp - a.lastMessage.timestamp);
    } catch (e) {
      console.warn("[ChatStorage] Failed to get all conversations:", e);
      return [];
    }
  },
};
