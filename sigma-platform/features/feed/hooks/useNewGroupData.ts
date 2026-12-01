/**
 * useNewGroupData
 * Handles real group creation via Ejabberd MUC.
 *
 * Flow:
 * 1. User picks a group name and selects members from the platform's user list.
 * 2. On "Create":
 *    a. Generate a unique roomId slug.
 *    b. POST /Chat/create-group-ejabberd   → creates the MUC room.
 *    c. POST /Chat/add-member-ejabberd     → adds each selected member.
 *    d. Navigate to GroupChatScreen with { roomId, groupName, memberIds }.
 */
import { useMemo, useState } from "react";
import { useAuth } from "../../../navigation/AuthContext";
import EjabberdChatService from "../../../services/EjabberdChatService";
import { useUserSearch, type UserProfile } from "./useUserSearch";
import { upsertGroupConversation } from "../utils/groupConversationsStorage";

const GROUP_INVITE_PREFIX = "[GROUP_INVITE]";

export function useNewGroupData() {
  const { user } = useAuth();
  const myProfileId = user ? String((user as any).profileId ?? "") : "";

  const { users: allUsers, loading: usersLoading, error: usersError } = useUserSearch({ prefillAllOnEmpty: true });

  const [groupName, setGroupName] = useState("");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return allUsers;
    return allUsers.filter(
      (u) =>
        u.fullName.toLowerCase().includes(normalized) ||
        u.userName.toLowerCase().includes(normalized)
    );
  }, [allUsers, query]);

  const selectedUsers = useMemo(
    () => allUsers.filter((u) => selectedIds.includes(String(u.profileId))),
    [allUsers, selectedIds]
  );

  const toggleSelected = (profileId: string) => {
    setSelectedIds((prev) =>
      prev.includes(profileId)
        ? prev.filter((id) => id !== profileId)
        : [...prev, profileId]
    );
  };

  /**
   * Creates the Ejabberd MUC room, adds all selected members, then returns
   * the { roomId, groupName, memberIds } payload for navigation.
   */
  const createGroup = async (): Promise<{ roomId: string; groupName: string; memberIds: string[] } | null> => {
    const name = groupName.trim();
    if (!name) {
      setCreateError("Please enter a group name.");
      return null;
    }
    if (selectedIds.length === 0) {
      setCreateError("Please select at least one member.");
      return null;
    }

    setCreating(true);
    setCreateError(null);

    // Build a slug: e.g. "group_1744100213_42"
    const roomId = `group_${Date.now()}_${myProfileId}`;

    try {
      // 1. Create the MUC room and persist creator membership.
      await EjabberdChatService.joinGroup(EjabberdChatService.mucRoomJid(roomId), name);

      // 2. Promote creator to owner (required for stable admin + posting on many Ejabberd configs)
      await EjabberdChatService.setRoomAffiliation(roomId, myProfileId, "owner");

      // 3. Add each selected member (skip self — already owner)
      for (const memberId of selectedIds) {
        if (memberId === myProfileId) continue;
        await EjabberdChatService.assignGroup(EjabberdChatService.mucRoomJid(roomId), memberId, name, "added");
        // Improve invite delivery probability by linking roster first (best effort).
        try {
          await EjabberdChatService.addContact(myProfileId, memberId, `Group ${name}`);
          await EjabberdChatService.addContact(memberId, myProfileId, `Group ${name}`);
        } catch {
          // Non-fatal: invite may still deliver without roster entry.
        }

        // Fallback signal for clients that do not receive immediate MUC metadata.
        // Non-fatal by design: group creation should still succeed if this fails.
        try {
          await EjabberdChatService.sendMessage({
            fromUsername: myProfileId,
            toUsername: memberId,
            subjects: "group-invite",
            message: `${GROUP_INVITE_PREFIX}${JSON.stringify({ roomId, groupName: name })}`,
          });
        } catch {
          // Keep going; inbox can still discover group from MUC traffic.
        }
      }

      await upsertGroupConversation(myProfileId, {
        roomId,
        groupName: name,
        memberIds: selectedIds,
      });

      return { roomId, groupName: name, memberIds: selectedIds };
    } catch (e: any) {
      setCreateError(e?.message ?? "Failed to create group. Please try again.");
      return null;
    } finally {
      setCreating(false);
    }
  };

  return {
    groupName,
    setGroupName,
    query,
    setQuery,
    users: filteredUsers,
    allUsers,
    selectedUsers,
    selectedIds,
    toggleSelected,
    creating,
    createError,
    createGroup,
    usersLoading,
    usersError,
  };
}
