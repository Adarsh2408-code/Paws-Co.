import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";
import type { AuthUser } from "../../auth/types/auth.types";
import EjabberdChatService, {
  type GroupMembership,
  type GroupMembershipUpdatedEvent,
} from "../../../services/EjabberdChatService";
import {
  loadGroupConversations,
  removeGroupConversation,
  upsertGroupConversation,
} from "../utils/groupConversationsStorage";

function roomIdFromJid(roomJid: string): string {
  const bare = String(roomJid ?? "").split("/")[0];
  return bare.includes("@") ? bare.split("@")[0] : bare;
}

function persistMembership(myProfileId: string, membership: GroupMembership) {
  const roomId = roomIdFromJid(membership.roomJid || membership.roomName);
  if (!roomId) return Promise.resolve();

  return upsertGroupConversation(myProfileId, {
    roomId,
    groupName: membership.groupName || membership.roomName || roomId,
    memberIds: [],
  });
}

export function useGroupMembershipSync(user: AuthUser | null, token: string | null) {
  const myProfileId = user?.profileId != null ? String(user.profileId) : "";
  const syncingRef = useRef(false);

  const syncJoinedGroups = useCallback(async () => {
    if (!token || !myProfileId || syncingRef.current) return;
    syncingRef.current = true;
    try {
      const groups = await EjabberdChatService.listJoinedGroups();
      await Promise.all(groups.map((group) => persistMembership(myProfileId, group)));
      const activeRoomIds = new Set(groups.map((group) => roomIdFromJid(group.roomJid || group.roomName)).filter(Boolean));
      const stored = await loadGroupConversations(myProfileId);
      await Promise.all(
        stored
          .filter((group) => !activeRoomIds.has(group.roomId))
          .map((group) => removeGroupConversation(myProfileId, group.roomId)),
      );
    } catch (e) {
      console.warn("[useGroupMembershipSync] group sync failed", e);
    } finally {
      syncingRef.current = false;
    }
  }, [myProfileId, token]);

  const handleMembershipEvents = useCallback(
    async (events: GroupMembershipUpdatedEvent[]) => {
      if (!myProfileId || events.length === 0) return;

      for (const event of events) {
        if (event.event !== "group_membership_updated") continue;
        if (event.action === "removed") {
          await Promise.all(event.groups.map((roomJid) => removeGroupConversation(myProfileId, roomIdFromJid(roomJid))));
        }
      }

      await syncJoinedGroups();
    },
    [myProfileId, syncJoinedGroups],
  );

  useEffect(() => {
    if (!token || !myProfileId) return;
    let stopped = false;

    void syncJoinedGroups();

    const loop = async () => {
      while (!stopped) {
        try {
          const events = await EjabberdChatService.pollGroupMembershipEvents();
          await handleMembershipEvents(events);
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 5000));
        }
      }
    };

    void loop();
    return () => {
      stopped = true;
    };
  }, [handleMembershipEvents, myProfileId, syncJoinedGroups, token]);

  useEffect(() => {
    if (!token || !myProfileId) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void syncJoinedGroups();
      }
    });

    return () => subscription.remove();
  }, [myProfileId, syncJoinedGroups, token]);
}
