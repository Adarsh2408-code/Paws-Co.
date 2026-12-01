import ApiClient from "../../../services/ApiClient";

export type ProfileListItem = {
  userId: string;
  userName: string;
  fullName: string;
  profileImage?: string | null;
  accountType: number;
  isVerified: boolean;
};

export type ConnectionUiState = "none" | "pendingOutgoing" | "pendingIncoming" | "connected";

export type ConnectionStatus = {
  state: ConnectionUiState;
  pendingRequestId: number | null;
};

export type ConnectionRequestRow = {
  id: number;
  requesterId: string;
  targetUserId: string;
  status: number;
  createdUtc: string;
  respondedUtc?: string | null;
  peerUserId: string;
  peerUserName: string;
  peerFullName: string;
  peerProfileImage?: string | null;
};

export type PendingConnections = {
  incoming: ConnectionRequestRow[];
  outgoing: ConnectionRequestRow[];
};

export type ProfileInsights = {
  viewsLast7Days: number;
  viewsLast30Days: number;
  uniqueViewersLast7Days: number;
  connectionCount: number;
  newConnectionsLast30Days: number;
  pendingIncomingCount: number;
  followerCount: number;
  followingCount: number;
};

/** API returns enum as int: 0 None, 1 PendingOutgoing, 2 PendingIncoming, 3 Connected */
function mapConnectionState(raw: unknown): ConnectionUiState {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (n === 1) return "pendingOutgoing";
  if (n === 2) return "pendingIncoming";
  if (n === 3) return "connected";
  return "none";
}

export async function getConnectionStatus(targetUserId: string): Promise<ConnectionStatus> {
  const res = await ApiClient.get<{ state?: unknown; pendingRequestId?: number | null }>(
    `/Connections/status/${encodeURIComponent(targetUserId)}`,
  );
  const d = res.data as { state?: unknown; pendingRequestId?: number | null };
  return {
    state: mapConnectionState(d?.state),
    pendingRequestId: d?.pendingRequestId ?? null,
  };
}

export async function sendConnectionRequest(targetUserId: string): Promise<number> {
  const res = await ApiClient.post<{ id?: number }>(`/Connections/${encodeURIComponent(targetUserId)}/request`);
  const id = (res.data as { id?: number })?.id;
  return typeof id === "number" ? id : 0;
}

export async function acceptConnectionRequest(requestId: number): Promise<void> {
  await ApiClient.post(`/Connections/requests/${requestId}/accept`);
}

export async function rejectConnectionRequest(requestId: number): Promise<void> {
  await ApiClient.post(`/Connections/requests/${requestId}/reject`);
}

export async function cancelConnectionRequest(requestId: number): Promise<void> {
  await ApiClient.delete(`/Connections/requests/${requestId}`);
}

export async function removeConnection(otherUserId: string): Promise<void> {
  await ApiClient.delete(`/Connections/partner/${encodeURIComponent(otherUserId)}`);
}

export async function getPendingConnections(): Promise<PendingConnections> {
  const res = await ApiClient.get<PendingConnections>(`/Connections/pending`);
  const d = res.data as PendingConnections;
  return {
    incoming: Array.isArray(d?.incoming) ? d.incoming : [],
    outgoing: Array.isArray(d?.outgoing) ? d.outgoing : [],
  };
}

export type FollowUiState = "none" | "following" | "pendingOutgoing" | "pendingIncoming";

export type FollowStatus = {
  state: FollowUiState;
  pendingRequestId: number | null;
};

/** API: 0 None, 1 Following, 2 PendingOutgoing, 3 PendingIncoming */
function mapFollowState(raw: unknown): FollowUiState {
  const n = typeof raw === "number" ? raw : Number(raw);
  if (n === 1) return "following";
  if (n === 2) return "pendingOutgoing";
  if (n === 3) return "pendingIncoming";
  return "none";
}

export async function getFollowStatus(targetUserId: string): Promise<FollowStatus> {
  const res = await ApiClient.get<{ state?: unknown; pendingRequestId?: number | null }>(
    `/Follows/status/${encodeURIComponent(targetUserId)}`,
  );
  const d = res.data as { state?: unknown; pendingRequestId?: number | null };
  return {
    state: mapFollowState(d?.state),
    pendingRequestId: d?.pendingRequestId ?? null,
  };
}

export async function acceptFollowRequest(requestId: number): Promise<void> {
  await ApiClient.post(`/Follows/requests/${requestId}/accept`);
}

export async function rejectFollowRequest(requestId: number): Promise<void> {
  await ApiClient.post(`/Follows/requests/${requestId}/reject`);
}

export async function cancelFollowRequest(requestId: number): Promise<void> {
  await ApiClient.delete(`/Follows/requests/${requestId}`);
}

export async function getFollowersList(userId: string, skip = 0, take = 50): Promise<ProfileListItem[]> {
  const res = await ApiClient.get<ProfileListItem[]>(`/Follows/${encodeURIComponent(userId)}/followers`, {
    params: { skip, take },
  });
  return Array.isArray(res.data) ? res.data : [];
}

export async function getFollowingList(userId: string, skip = 0, take = 50): Promise<ProfileListItem[]> {
  const res = await ApiClient.get<ProfileListItem[]>(`/Follows/${encodeURIComponent(userId)}/following`, {
    params: { skip, take },
  });
  return Array.isArray(res.data) ? res.data : [];
}

export async function getConnectionCount(userId: string): Promise<number> {
  const res = await ApiClient.get<number>(`/Connections/${encodeURIComponent(userId)}/count`);
  return typeof res.data === "number" ? res.data : 0;
}

export async function getAcceptedConnections(userId: string, skip = 0, take = 50): Promise<ProfileListItem[]> {
  const res = await ApiClient.get<ProfileListItem[]>(
    `/Connections/${encodeURIComponent(userId)}/accepted`,
    { params: { skip, take } },
  );
  return Array.isArray(res.data) ? res.data : [];
}

export async function searchMyConnections(params: {
  q?: string;
  accountType?: number;
  verifiedOnly?: boolean;
  take?: number;
}): Promise<ProfileListItem[]> {
  const res = await ApiClient.get<ProfileListItem[]>(`/Connections/me/search`, { params });
  return Array.isArray(res.data) ? res.data : [];
}

export async function recordProfileView(profileUserId: string): Promise<void> {
  await ApiClient.post(`/ProfileViews/${encodeURIComponent(profileUserId)}`);
}

export async function getMyProfileInsights(): Promise<ProfileInsights> {
  const res = await ApiClient.get<ProfileInsights>(`/ProfileViews/me/insights`);
  return res.data as ProfileInsights;
}

export async function blockUser(userId: string): Promise<void> {
  await ApiClient.post(`/Social/block/${encodeURIComponent(userId)}`);
}

export async function unblockUser(userId: string): Promise<void> {
  await ApiClient.delete(`/Social/block/${encodeURIComponent(userId)}`);
}

export async function muteUser(userId: string): Promise<void> {
  await ApiClient.post(`/Social/mute/${encodeURIComponent(userId)}`);
}

export async function unmuteUser(userId: string): Promise<void> {
  await ApiClient.delete(`/Social/mute/${encodeURIComponent(userId)}`);
}

export async function reportUser(targetUserId: string, reason: string, details?: string): Promise<void> {
  await ApiClient.post(`/Reports`, {
    targetType: 1,
    targetId: targetUserId,
    reason,
    details: details ?? "",
    severity: 2,
  });
}

export async function getTrendingAccounts(take = 24): Promise<ProfileListItem[]> {
  const res = await ApiClient.get<ProfileListItem[]>(`/Follows/trending`, { params: { take } });
  return Array.isArray(res.data) ? res.data : [];
}

/** kind: 0 pymk, 1 creators, 2 businesses */
export async function getSuggestedAccounts(kind: number, take = 30): Promise<ProfileListItem[]> {
  const res = await ApiClient.get<ProfileListItem[]>(`/Follows/suggested`, { params: { kind, take } });
  return Array.isArray(res.data) ? res.data : [];
}
