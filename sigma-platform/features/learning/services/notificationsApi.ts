import ApiClient from "../../../services/ApiClient";

export type InboxNotification = {
  message: string;
  url?: string | null;
  senderId: string;
  receiverId: string;
};

export type PullNotificationsResult = {
  count: number;
  notifications: InboxNotification[];
};

/** GET /api/Notifications/{userId} — fetches and removes messages from the server queue (RabbitMQ). */
export async function pullNotificationsForCurrentUser(
  userId: string,
  max: number = 50,
): Promise<PullNotificationsResult> {
  const res = await ApiClient.get<PullNotificationsResult>(`/Notifications/${encodeURIComponent(userId)}`, {
    params: { max },
  });
  const d = res.data;
  return {
    count: typeof d?.count === "number" ? d.count : 0,
    notifications: Array.isArray(d?.notifications) ? d.notifications : [],
  };
}

export function parseQueryParam(url: string | null | undefined, key: string): string | null {
  if (!url || !key) return null;
  const m = url.match(new RegExp(`[?&]${key}=([^&]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

export function parseFollowRequestIdFromUrl(url: string | null | undefined): number | null {
  const raw = parseQueryParam(url ?? "", "followRequestId");
  if (raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}
