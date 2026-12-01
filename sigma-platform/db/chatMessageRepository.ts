import { Q } from "@nozbe/watermelondb";
import type { Database } from "@nozbe/watermelondb";
import { CHAT_TABLE } from "./schema";
import { getChatKey } from "../utils/chatStorageKey";
import type { StoredMessage } from "../utils/chatMessageTypes";
import type ChatMessageRecord from "./model/ChatMessageRecord";

function toStored(row: ChatMessageRecord): StoredMessage {
  return {
    id: row.id,
    type: row.direction === "sent" ? "sent" : "received",
    text: row.body,
    imageUrl: row.imageUrl || undefined,
    status: (row.status as StoredMessage["status"]) || undefined,
    timestamp: row.createdAt,
    ...(row.senderLabel ? { senderLabel: row.senderLabel } : {}),
  };
}

async function importLegacyIfEmpty(
  database: Database,
  ownerId: string,
  peerId: string,
): Promise<void> {
  const col = database.collections.get<ChatMessageRecord>(CHAT_TABLE);
  const existing = await col
    .query(Q.where("owner_id", ownerId), Q.where("peer_id", peerId), Q.take(1))
    .fetch();
  if (existing.length > 0) return;

  const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
  const key = getChatKey(ownerId, peerId);
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return;
  let legacy: StoredMessage[];
  try {
    legacy = JSON.parse(raw) as StoredMessage[];
  } catch {
    return;
  }
  if (!Array.isArray(legacy) || legacy.length === 0) return;

  await database.write(async () => {
    for (const m of legacy) {
      const direction = m.type === "sent" || m.type === "received" ? m.type : "received";
      await col.create((rec) => {
        rec._raw.id = m.id;
        rec.ownerId = ownerId;
        rec.peerId = peerId;
        rec.direction = direction;
        rec.body = m.text;
        rec.imageUrl = m.imageUrl;
        rec.status = m.status;
        rec.createdAt = m.timestamp ?? Date.now();
        if (m.senderLabel) {
          rec.senderLabel = m.senderLabel;
        }
      });
    }
  });
}

export const chatMessageRepository = {
  async loadMessages(database: Database, ownerId: string, peerId: string): Promise<StoredMessage[]> {
    await importLegacyIfEmpty(database, ownerId, peerId);
    const col = database.collections.get<ChatMessageRecord>(CHAT_TABLE);
    const rows = await col
      .query(
        Q.where("owner_id", ownerId),
        Q.where("peer_id", peerId),
        Q.sortBy("created_at", Q.asc),
      )
      .fetch();
    return rows.map(toStored);
  },

  async saveMessages(database: Database, ownerId: string, peerId: string, messages: StoredMessage[]): Promise<void> {
    const col = database.collections.get<ChatMessageRecord>(CHAT_TABLE);
    const current = await col
      .query(Q.where("owner_id", ownerId), Q.where("peer_id", peerId))
      .fetch();
    await database.write(async () => {
      for (const r of current) {
        await r.destroyPermanently();
      }
      for (const m of messages) {
        const direction = m.type === "sent" || m.type === "received" ? m.type : "received";
        await col.create((rec) => {
          rec._raw.id = m.id;
          rec.ownerId = ownerId;
          rec.peerId = peerId;
          rec.direction = direction;
          rec.body = m.text;
          rec.imageUrl = m.imageUrl;
          rec.status = m.status;
          rec.createdAt = m.timestamp ?? Date.now();
          if (m.senderLabel) {
            rec.senderLabel = m.senderLabel;
          }
        });
      }
    });
  },

  async appendMessage(database: Database, ownerId: string, peerId: string, message: StoredMessage): Promise<void> {
    const col = database.collections.get<ChatMessageRecord>(CHAT_TABLE);
    await importLegacyIfEmpty(database, ownerId, peerId);
    const dup = await col.query(Q.where("id", message.id)).fetch();
    if (dup.length > 0) return;
    const direction = message.type === "sent" || message.type === "received" ? message.type : "received";
    await database.write(async () => {
      await col.create((rec) => {
        rec._raw.id = message.id;
        rec.ownerId = ownerId;
        rec.peerId = peerId;
        rec.direction = direction;
        rec.body = message.text;
        rec.imageUrl = message.imageUrl;
        rec.status = message.status;
        rec.createdAt = message.timestamp ?? Date.now();
        if (message.senderLabel) {
          rec.senderLabel = message.senderLabel;
        }
      });
    });
  },

  async updateMessageStatus(
    database: Database,
    ownerId: string,
    peerId: string,
    messageId: string,
    status: NonNullable<StoredMessage["status"]>,
  ): Promise<void> {
    const col = database.collections.get<ChatMessageRecord>(CHAT_TABLE);
    await importLegacyIfEmpty(database, ownerId, peerId);
    const found = await col.query(Q.where("id", messageId), Q.where("owner_id", ownerId), Q.where("peer_id", peerId)).fetch();
    const row = found[0];
    if (!row) return;
    await database.write(async () => {
      await row.update((r) => {
        r.status = status;
      });
    });
  },

  async markAllOutgoingAsSeen(database: Database, ownerId: string, peerId: string): Promise<void> {
    const col = database.collections.get<ChatMessageRecord>(CHAT_TABLE);
    await importLegacyIfEmpty(database, ownerId, peerId);
    const rows = await col
      .query(
        Q.where("owner_id", ownerId),
        Q.where("peer_id", peerId),
        Q.where("direction", "sent"),
      )
      .fetch();
    await database.write(async () => {
      for (const r of rows) {
        if (r.status === "failed") continue;
        await r.update((row) => {
          row.status = "seen";
        });
      }
    });
  },

  async deleteMessage(database: Database, ownerId: string, peerId: string, messageId: string): Promise<void> {
    await importLegacyIfEmpty(database, ownerId, peerId);
    const col = database.collections.get<ChatMessageRecord>(CHAT_TABLE);
    const found = await col
      .query(Q.where("id", messageId), Q.where("owner_id", ownerId), Q.where("peer_id", peerId))
      .fetch();
    const row = found[0];
    if (!row) return;
    await database.write(async () => {
      await row.destroyPermanently();
    });
  },

  async clearConversation(database: Database, ownerId: string, peerId: string): Promise<void> {
    const col = database.collections.get<ChatMessageRecord>(CHAT_TABLE);
    const rows = await col.query(Q.where("owner_id", ownerId), Q.where("peer_id", peerId)).fetch();
    await database.write(async () => {
      for (const r of rows) {
        await r.destroyPermanently();
      }
    });
    const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
    const key = getChatKey(ownerId, peerId);
    try {
      await AsyncStorage.setItem(key, JSON.stringify([]));
    } catch {
      /* ignore */
    }
  },

  async getAllConversations(
    database: Database,
    myId: string,
  ): Promise<{ recipientId: string; lastMessage: StoredMessage }[]> {
    const col = database.collections.get<ChatMessageRecord>(CHAT_TABLE);
    const all = await col.query(Q.where("owner_id", myId)).fetch();
    const byPeer = new Map<string, ChatMessageRecord>();
    for (const r of all) {
      if (r.ownerId.startsWith("group_")) continue;
      const cur = byPeer.get(r.peerId);
      if (!cur || r.createdAt > cur.createdAt) {
        byPeer.set(r.peerId, r);
      }
    }
    return [...byPeer.entries()]
      .map(([recipientId, last]) => ({ recipientId, lastMessage: toStored(last) }))
      .sort((a, b) => b.lastMessage.timestamp! - a.lastMessage.timestamp!);
  },
};
