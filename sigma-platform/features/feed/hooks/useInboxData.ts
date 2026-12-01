import { useEffect, useMemo, useState, useCallback } from "react";
import { useIsFocused } from "@react-navigation/native";
import { ChatStorage } from "../../../utils/ChatStorage";
import { isChatControlWireBody } from "../../../utils/chatWireGuards";
import { useAuth } from "../../../navigation/AuthContext";
import EjabberdChatService from "../../../services/EjabberdChatService";
import { useUserSearch } from "./useUserSearch";
import type { Conversation } from "../types/feed.types";
import { loadGroupConversations, upsertGroupConversation } from "../utils/groupConversationsStorage";

const GROUP_BUCKET = "group_";
const GROUP_RECIPIENT = "room";
const GROUP_HINT_PREFIX = "group_";
const GROUP_INVITE_PREFIX = "[GROUP_INVITE]";

function readField(msg: any, ...keys: string[]): string {
  for (const key of keys) {
    const value = msg?.[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return "";
}

function extractGroupRoomId(msg: any): string | null {
  const candidates = [
    readField(msg, "from", "From", "sender", "Sender"),
    readField(msg, "to", "To", "receiver", "Receiver"),
    readField(msg, "roomName", "room", "roomId", "RoomName", "Room", "RoomId"),
  ].filter(Boolean);

  for (const raw of candidates) {
    const value = raw.toLowerCase();
    // Typical MUC JID: room123@conference.host[/nickname]
    if (value.includes("@conference.")) {
      const bare = raw.split("/")[0];
      return bare.split("@")[0] || null;
    }
    // Fallback for room slug only payloads
    if (value.startsWith(GROUP_HINT_PREFIX)) {
      return raw;
    }
  }
  return null;
}

export function useInboxData() {
  const { user } = useAuth();
  /** When false (e.g. user opened 1:1 or group chat on top of this stack), do not call GET /Chat/messages — it clears the server queue; useEjabberdChat / useGroupChat must be the only consumer. */
  const isInboxFocused = useIsFocused();
  const myProfileId = user ? String((user as any).profileId ?? "") : "";
  // Seed directory so inbox rows and chat headers resolve real names (not "User 123")
  const { users: allProfiles, loading: profilesLoading, allUsers } = useUserSearch({
    seedOnEmptyQuery: true,
  });

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    if (!myProfileId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // 1. Poll for any new ones from the server (only while Messages list is visible)
      const raw =
        isInboxFocused
          ? await EjabberdChatService.getReceivedMessages()
          : [];
      if (Array.isArray(raw) && raw.length > 0) {
        for (const m of raw) {
          const fromFull = readField(m, "from", "From", "sender", "Sender");
          const from = fromFull.split("@")[0];
          const id = m.id ?? m.Id ?? m.messageId ?? `recv-${Date.now()}-${Math.random()}`;
          const body = m.body ?? m.Body ?? m.message ?? m.Message ?? m.content ?? "";
          const subject = readField(m, "subjects", "subject", "Subjects", "Subject");
          if (!from && !extractGroupRoomId(m)) continue;

          if (
            (typeof body === "string" && body.startsWith(GROUP_INVITE_PREFIX)) ||
            subject.toLowerCase().includes("group-invite")
          ) {
            const payloadRaw = body.slice(GROUP_INVITE_PREFIX.length).trim();
            try {
              const payload = payloadRaw ? (JSON.parse(payloadRaw) as { roomId?: string; groupName?: string }) : {};
              const roomId = payload?.roomId || extractGroupRoomId(m);
              if (roomId) {
                await upsertGroupConversation(myProfileId, {
                  roomId: String(roomId),
                  groupName: String(payload.groupName ?? roomId),
                  memberIds: [],
                });
                continue;
              }
            } catch {
              const roomId = extractGroupRoomId(m);
              if (roomId) {
                await upsertGroupConversation(myProfileId, {
                  roomId: String(roomId),
                  groupName: String(roomId),
                  memberIds: [],
                });
                continue;
              }
              // Ignore malformed invite payloads and continue normal parsing.
            }
          }

          const groupRoomId = extractGroupRoomId(m);
          if (groupRoomId) {
            if (typeof body === "string" && isChatControlWireBody(body)) {
              continue;
            }
            const senderLabel = fromFull.includes("/") ? fromFull.split("/")[1] : undefined;
            if (body) {
              await ChatStorage.appendMessage(`${GROUP_BUCKET}${groupRoomId}`, GROUP_RECIPIENT, {
                id,
                type: "received",
                text: body,
                imageUrl: body.startsWith("[IMAGE]") ? body.replace("[IMAGE]", "").trim() : undefined,
                status: "delivered",
                timestamp: Date.now(),
                ...(senderLabel ? { senderLabel } : {}),
              });
            }

            const groupName =
              readField(m, "groupName", "GroupName", "roomDisplayName", "RoomDisplayName", "subject", "subjects") ||
              groupRoomId;
            await upsertGroupConversation(myProfileId, {
              roomId: groupRoomId,
              groupName,
              memberIds: [],
            });
            continue;
          }

          // Save to direct thread (skip read-receipt / typing wire — those are not chat text)
          if (!body) continue;
          if (typeof body === "string" && isChatControlWireBody(body)) {
            continue;
          }
          await ChatStorage.appendMessage(myProfileId, from, {
            id,
            type: "received",
            text: body.startsWith("[IMAGE]") ? "📷 Image" : body,
            imageUrl: body.startsWith("[IMAGE]") ? body.replace("[IMAGE]", "").trim() : undefined,
            status: "delivered",
            timestamp: Date.now(),
          });
        }
      }

      try {
        const joinedGroups = await EjabberdChatService.listJoinedGroups();
        for (const group of joinedGroups) {
          const roomId = extractRoomId(group.roomJid || group.roomName);
          if (!roomId) continue;
          await upsertGroupConversation(myProfileId, {
            roomId,
            groupName: group.groupName || group.roomName || roomId,
            memberIds: [],
          });
        }
      } catch (e) {
        console.warn("[useInboxData] group membership sync failed", e);
      }

      // 2. Load direct conversations from local storage
      const directStored = await ChatStorage.getAllConversations(myProfileId);
      const mappedDirect: Array<Conversation & { sortTs: number }> = [];
      for (const item of directStored) {
        if (typeof item.lastMessage.text === "string" && item.lastMessage.text.startsWith(GROUP_INVITE_PREFIX)) {
          const payloadRaw = item.lastMessage.text.slice(GROUP_INVITE_PREFIX.length).trim();
          try {
            const payload = JSON.parse(payloadRaw) as { roomId?: string; groupName?: string };
            if (payload?.roomId) {
              await upsertGroupConversation(myProfileId, {
                roomId: String(payload.roomId),
                groupName: String(payload.groupName ?? payload.roomId),
                memberIds: [],
                updatedAt: item.lastMessage.timestamp,
              });
              continue;
            }
          } catch {
            // Keep row as direct message if invite payload is malformed.
          }
        }

        const profile = allUsers.find((p) => String(p.profileId) === item.recipientId);
        const rawPreview = item.lastMessage.text;
        const lastPreview =
          typeof rawPreview === "string" && isChatControlWireBody(rawPreview) ? "Message" : rawPreview;

        const userName = profile?.userName?.trim();
        const fullName = profile?.fullName?.trim();
        mappedDirect.push({
          id: item.recipientId,
          username: userName || `User ${item.recipientId}`,
          // Prefer UserDetails.userName (handle), not full name, for list + chat header
          displayName: userName || fullName || `User ${item.recipientId}`,
          lastMessage: lastPreview,
          time: "",
          online: false,
          inboxType: classifyConversationLane(
            typeof rawPreview === "string" && isChatControlWireBody(rawPreview) ? "" : rawPreview,
          ),
          conversationKind: "direct",
          sortTs: item.lastMessage.timestamp,
          peerAvatarUrl: profile?.profileImage ?? undefined,
        });
      }

      // 3. Load persisted group conversations and merge with last local message
      const storedGroups = await loadGroupConversations(myProfileId);
      const mappedGroups = await Promise.all(
        storedGroups.map(async (group) => {
          const history = await ChatStorage.loadMessages(`${GROUP_BUCKET}${group.roomId}`, GROUP_RECIPIENT);
          const last = history.length > 0 ? history[history.length - 1] : null;
          const sortTs = last?.timestamp ?? group.updatedAt ?? Date.now();
          return {
            id: `group:${group.roomId}`,
            username: group.groupName || group.roomId,
            displayName: group.groupName || group.roomId,
            lastMessage: last ? (last.text.startsWith("[IMAGE]") ? "📷 Image" : last.text) : "No messages yet",
            time: "",
            online: false,
            inboxType: "primary" as const,
            conversationKind: "group" as const,
            roomId: group.roomId,
            memberIds: group.memberIds ?? [],
            sortTs,
          };
        }),
      );

      const merged = [...mappedDirect, ...mappedGroups]
        .sort((a, b) => b.sortTs - a.sortTs)
        .map(({ sortTs, ...conversation }) => {
          const date = new Date(sortTs);
          const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          return { ...conversation, time: timeStr };
        });

      setConversations(merged);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load inbox.");
    } finally {
      setLoading(false);
    }
  }, [myProfileId, allUsers, isInboxFocused]);

  useEffect(() => {
    if (!profilesLoading) {
      void loadConversations();
      const interval = setInterval(() => {
        void loadConversations();
      }, 5000); // Check for updates every 5s
      return () => clearInterval(interval);
    }
  }, [profilesLoading, loadConversations]);

  const filteredConversations = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return conversations;
    return conversations.filter(
      (item) => 
        item.username.toLowerCase().includes(normalized) || 
        item.displayName.toLowerCase().includes(normalized),
    );
  }, [conversations, query]);

  return { query, setQuery, conversations: filteredConversations, loading: loading || profilesLoading, error, refresh: loadConversations };
}

function classifyConversationLane(lastMessage: string): "primary" | "sales" | "support" {
  const text = (lastMessage || "").toLowerCase();
  const supportHints = ["support", "issue", "ticket", "problem", "helpdesk", "refund"];
  const salesHints = ["buy", "price", "quote", "order", "invoice", "checkout", "plan"];

  if (supportHints.some((hint) => text.includes(hint))) return "support";
  if (salesHints.some((hint) => text.includes(hint))) return "sales";
  return "primary";
}

function extractRoomId(roomJid: string): string {
  const bare = String(roomJid ?? "").split("/")[0];
  return bare.includes("@") ? bare.split("@")[0] : bare;
}
