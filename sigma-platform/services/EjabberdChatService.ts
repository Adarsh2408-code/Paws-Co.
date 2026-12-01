/**
 * EjabberdChatService
 * Wraps the backend /api/Chat/* endpoints for Ejabberd-based messaging.
 * Username and password for all operations are derived from the user's profileId
 * (the numeric ID returned by GET /api/UserDetails/me).
 */
import ApiClient from './ApiClient';
import { API_BASE_URL, EJABBERD_XMPP_HOST } from '../utils/CONSTANTS';
import { appendLocalMediaAsMultipartFile, AWS_MEDIA_UPLOAD_PATH } from './mediaService';

export interface EjabberdMessage {
  id: string;
  from: string;
  to: string;
  body: string;
  timestamp: number;
  type: 'sent' | 'received';
}

export interface EjabberdSendPayload {
  fromUsername: string;
  toUsername: string;
  subjects: string;
  message: string;
}

export interface GroupMembership {
  userId: string;
  roomJid: string;
  roomName: string;
  groupName: string;
}

export interface GroupMembershipUpdatedEvent {
  event: 'group_membership_updated';
  user_id: string;
  groups: string[];
  action: 'added' | 'removed';
}

const EjabberdChatService = {
  /**
   * Send a message via Ejabberd.
   * fromUsername and toUsername should be the profileId (as string).
   */
  async sendMessage(payload: EjabberdSendPayload): Promise<boolean> {
    const response = await ApiClient.post('/Chat/message-ejabberd', {
      fromUsername: payload.fromUsername,
      toUsername: payload.toUsername,
      subjects: payload.subjects,
      message: payload.message,
    });
    return response.status === 200;
  },

  /**
   * Poll for received messages from the XMPP client.
   * Returns an array of raw message objects from the backend.
   */
  async getReceivedMessages(): Promise<any[]> {
    const response = await ApiClient.get('/Chat/messages');
    const raw = response.data;
    let data: any[] = [];
    if (Array.isArray(raw)) {
      data = raw;
    } else if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
      data = (raw as { data: any[] }).data;
    }
    if (data.length > 0) {
      console.log('[EjabberdChatService] Received messages payload:', JSON.stringify(data));
    }
    return data;
  },

  /**
   * Returns usernames registered in Ejabberd.
   */
  async getRegisteredUsers(): Promise<string[]> {
    const response = await ApiClient.get<string[] | { users?: string[]; data?: string[] }>('/Chat/registered-users-ejabberd');
    const raw = response.data;
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.users) ? raw.users : Array.isArray(raw?.data) ? raw.data : [];
    return list
      .map((u) => String(u ?? "").trim())
      .filter((u) => u.length > 0);
  },

  /**
   * Add a contact to the user's roster (bidirectional).
   * localUser = current user's profileId, remoteUser = other user's profileId.
   */
  async addContact(localUser: string, remoteUser: string, nickname: string): Promise<boolean> {
    const response = await ApiClient.post('/Chat/add-contact-ejabberd', {
      localUser,
      remoteUser,
      nickname,
    });
    return response.status === 200;
  },

  /**
   * Register/connect current user to the Ejabberd server.
   * Should be called on login with the user's profileId.
   */
  async registerUser(username: string, password: string): Promise<boolean> {
    try {
      const response = await ApiClient.post('/Chat/register-ejabberd', { username, password });
      return response.status === 200;
    }
    catch {
      // If registration fails (e.g. already registered), treat as non-fatal
      return true;
    }
  },

  /**
   * Upload image to AWS media endpoint, then send URL in chat wire format.
   */
  async sendImage(params: {
    fromUsername: string;
    toUsername: string;
    imageUri: string;
    fileName: string;
    mimeType: string;
  }): Promise<string> {
    try {
      console.log('[sendImage] Initiating upload for:', params.fileName);

      // 1. Create FormData
      const formData = new FormData();
      await appendLocalMediaAsMultipartFile(formData, params.imageUri, params.fileName, 'image');

      // 2. Upload image to AWS media endpoint
      const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
      const uploadUrl = `${baseUrl}${AWS_MEDIA_UPLOAD_PATH}?folder=${encodeURIComponent('chat-images')}`;

      console.log('[sendImage] POSTing to:', uploadUrl);

      const response = await ApiClient.post<unknown>(uploadUrl, formData);
      const data = response.data as any;
      const url = data.url || data.Url || data?.data?.url || data?.data?.Url;
      if (!url || typeof url !== 'string') {
        throw new Error('Upload did not return a URL.');
      }

      await this.sendMessage({
        fromUsername: params.fromUsername,
        toUsername: params.toUsername,
        subjects: 'chat',
        message: `[IMAGE]${url}`,
      });

      console.log('[sendImage] Success, URL:', url);
      return url;

    } catch (e) {
      console.error('sendImage Error:', e);
      throw e;
    }
  },

  // ── GROUP (MUC) OPERATIONS ────────────────────────────────────────────────

  /**
   * Create an Ejabberd MUC room.
   * roomName should be a unique slug (e.g. "group_1744100213_3").
   */
  async createGroup(roomName: string): Promise<boolean> {
    const response = await ApiClient.post('/Chat/create-group-ejabberd', { roomName });
    return response.status === 200;
  },

  /**
   * Add a member to an Ejabberd MUC room.
   * userJid should be the member's profileId (Ejabberd username).
   */
  async addGroupMember(roomName: string, userJid: string): Promise<boolean> {
    const response = await ApiClient.post('/Chat/add-member-ejabberd', { roomName, userJid });
    return response.status === 200;
  },

  /**
   * Remove a member from an Ejabberd MUC room.
   */
  async kickGroupMember(roomName: string, userJid: string): Promise<boolean> {
    const response = await ApiClient.post('/Chat/kick-member-ejabberd', { roomName, userJid });
    return response.status === 200;
  },

  /**
   * Delete an Ejabberd MUC room.
   */
  async deleteGroup(roomName: string): Promise<boolean> {
    const response = await ApiClient.post('/Chat/delete-group-ejabberd', { roomName });
    return response.status === 200;
  },

  /**
   * Set MUC affiliation (owner, admin, member, none, …) via Ejabberd admin API.
   */
  async setRoomAffiliation(roomName: string, userJid: string, affiliation: string): Promise<boolean> {
    const response = await ApiClient.post('/Chat/set_room_affiliation', {
      roomName,
      userJid,
      affiliation,
    });
    return response.status === 200;
  },

  async listJoinedGroups(): Promise<GroupMembership[]> {
    const response = await ApiClient.get<GroupMembership[] | { data?: GroupMembership[] }>('/Chat/groups');
    const raw = response.data;
    return Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
  },

  async joinGroup(roomJid: string, groupName?: string): Promise<GroupMembership | null> {
    const response = await ApiClient.post<{ membership?: GroupMembership }>('/Chat/groups/join', { roomJid, groupName });
    return response.data?.membership ?? null;
  },

  async leaveGroup(roomJid: string): Promise<GroupMembership | null> {
    const response = await ApiClient.post<{ membership?: GroupMembership }>('/Chat/groups/leave', { roomJid });
    return response.data?.membership ?? null;
  },

  async assignGroup(
    roomJid: string,
    userId: string | undefined,
    groupName: string | undefined,
    action: 'added' | 'removed' = 'added',
  ): Promise<GroupMembership | null> {
    const response = await ApiClient.post<{ membership?: GroupMembership }>('/Chat/groups/assign', { roomJid, userId, groupName, action });
    return response.data?.membership ?? null;
  },

  async pollGroupMembershipEvents(waitSeconds = 25): Promise<GroupMembershipUpdatedEvent[]> {
    const response = await ApiClient.get<GroupMembershipUpdatedEvent[] | { data?: GroupMembershipUpdatedEvent[] }>(
      `/Chat/group-membership/events?waitSeconds=${waitSeconds}`,
      { timeout: (waitSeconds + 5) * 1000 },
    );
    const raw = response.data;
    return Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
  },

  /**
   * Full MUC JID for a room slug (node only, no @).
   */
  mucRoomJid(roomName: string): string {
    const node = roomName.includes('@') ? roomName.split('@')[0] : roomName;
    return `${node}@conference.${EJABBERD_XMPP_HOST}`;
  },

  /**
   * Send a text message to a MUC room (Ejabberd `send_message` with type groupchat).
   */
  async sendGroupMessage(fromUsername: string, roomName: string, message: string): Promise<boolean> {
    const toUsername = this.mucRoomJid(roomName);
    return this.sendMessage({ fromUsername, toUsername, subjects: 'groupchat', message });
  },
};

export default EjabberdChatService;
