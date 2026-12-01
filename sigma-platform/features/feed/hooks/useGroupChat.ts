/**
 * useGroupChat
 * Drives a real-time GROUP chat screen against Ejabberd MUC.
 *
 * Supports:
 * - Text messages (send + receive via polling)
 * - Local history persistence via ChatStorage (keyed on roomId)
 * - Polling every 3s for new group messages
 *
 * MUC message protocol: messages from the room JID are filtered by roomId.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { useAuth } from '../../../navigation/AuthContext';
import EjabberdChatService from '../../../services/EjabberdChatService';
import { isChatControlWireBody } from '../../../utils/chatWireGuards';
import { ChatStorage, type StoredMessage } from '../../../utils/ChatStorage';
import RestAuthService from '../../../services/RestAuthService';

const IMAGE_PREFIX = '[IMAGE]';
const POLL_INTERVAL_MS = 3000;
// Group messages are stored under a special "group_" prefix so they don't
// collide with 1-1 chat threads.
const GROUP_BUCKET = 'group_';

export interface GroupDisplayMessage {
  id: string;
  type: 'sent' | 'received';
  text: string;
  senderLabel?: string;   // Shown above received messages (sender's profileId)
  imageUrl?: string;
  status?: 'sent' | 'delivered' | 'seen' | 'failed';
  timestamp?: number;
}

function parseBody(body: string): { text: string; imageUrl?: string } {
  if (body.startsWith(IMAGE_PREFIX)) {
    const url = body.slice(IMAGE_PREFIX.length).trim();
    return { text: '📷 Image', imageUrl: url };
  }
  return { text: body };
}

function toDisplay(m: StoredMessage): GroupDisplayMessage {
  const parsed = parseBody(m.text);
  return {
    id: m.id,
    type: m.type,
    text: parsed.text,
    senderLabel: (m as any).senderLabel,
    imageUrl: parsed.imageUrl ?? m.imageUrl,
    status: m.status,
    timestamp: m.timestamp,
  };
}

/** We store group history like: myProfileId = GROUP_BUCKET + roomId, recipientId = 'room' */
function groupStorageKey(roomId: string) {
  return `${GROUP_BUCKET}${roomId}`;
}

export function useGroupChat(roomId: string) {
  const { user } = useAuth();
  const isGroupScreenFocused = useIsFocused();
  const myUsername = user ? String((user as any).profileId ?? '') : '';

  const [messages, setMessages] = useState<GroupDisplayMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  const seenIds = useRef<Set<string>>(new Set());
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── 1. Load local history ─────────────────────────────────────────────────
  useEffect(() => {
    if (!myUsername) return;
    let cancelled = false;
    ChatStorage.loadMessages(groupStorageKey(roomId), 'room').then((stored) => {
      if (cancelled) return;
      const pruned = stored.filter((m) => !isChatControlWireBody(m.text));
      if (pruned.length !== stored.length) {
        void ChatStorage.saveMessages(groupStorageKey(roomId), 'room', pruned);
        pruned.forEach((m) => seenIds.current.add(m.id));
        setMessages(pruned.map(toDisplay));
      } else {
        stored.forEach((m) => seenIds.current.add(m.id));
        setMessages(stored.map(toDisplay));
      }
      setHistoryLoaded(true);
    });
    return () => { cancelled = true; };
  }, [myUsername, roomId]);

  // ── 2. Auto-connect XMPP ─────────────────────────────────────────────────
  useEffect(() => {
    if (!myUsername || !historyLoaded) return;
    let cancelled = false;
    const connect = async () => {
      try {
        await RestAuthService.connectEjabberd(myUsername, myUsername);
        await EjabberdChatService.joinGroup(EjabberdChatService.mucRoomJid(roomId), roomId);
        if (!cancelled) setConnected(true);
      } catch {
        if (!cancelled) setConnected(true); // still poll
      }
    };
    void connect();
    return () => { cancelled = true; };
  }, [myUsername, historyLoaded]);

  // ── 3. Poll for received group messages ───────────────────────────────────
  const pollMessages = useCallback(async () => {
    if (!myUsername || !isGroupScreenFocused) return;
    try {
      const raw = await EjabberdChatService.getReceivedMessages();
      if (!Array.isArray(raw) || raw.length === 0) return;

      // Filter messages from this MUC (any conference subdomain matching configured host)
      const roomLocal = roomId.toLowerCase();
      const mucPrefix = `${roomLocal}@conference.`;
      const fromRoom = raw.filter((m: any) => {
        const from = (m.from ?? m.From ?? m.sender ?? m.Sender ?? '').toString().toLowerCase();
        return from.startsWith(mucPrefix);
      });

      const newMsgs: GroupDisplayMessage[] = [];
      for (const m of fromRoom) {
        const id = m.id ?? m.Id ?? m.messageId ?? `recv-${Date.now()}-${Math.random()}`;
        if (seenIds.current.has(id)) continue;
        seenIds.current.add(id);

        const rawBody = m.body ?? m.Body ?? m.message ?? m.Message ?? m.content ?? '';
        if (!rawBody) continue;
        if (typeof rawBody === 'string' && isChatControlWireBody(rawBody)) continue;

        // Extract sender nickname from the full JID (roomId@conference/senderProfileId)
        const fromFull = (m.from ?? m.From ?? '').toString();
        const senderLabel = fromFull.includes('/') ? fromFull.split('/')[1] : undefined;

        const { text, imageUrl } = parseBody(rawBody);
        const msg: GroupDisplayMessage = {
          id,
          type: 'received',
          text,
          senderLabel,
          imageUrl,
          status: 'delivered',
          timestamp: Date.now(),
        };
        newMsgs.push(msg);

        // Persist raw wire body so reload + parseBody match 1:1 chat behaviour
        await ChatStorage.appendMessage(groupStorageKey(roomId), 'room', {
          id,
          type: 'received',
          text: rawBody,
          imageUrl,
          status: 'delivered',
          timestamp: msg.timestamp!,
          ...(senderLabel ? { senderLabel } : {}),
        } as StoredMessage);
      }

      if (newMsgs.length > 0) {
        setMessages((prev) => [...prev, ...newMsgs]);
      }
    } catch (e) {
      console.warn('[useGroupChat] Polling error:', e);
    }
  }, [myUsername, roomId, isGroupScreenFocused]);

  useEffect(() => {
    if (!historyLoaded) return;
    void pollMessages();
    pollTimer.current = setInterval(() => void pollMessages(), POLL_INTERVAL_MS);
    return () => { if (pollTimer.current != null) clearInterval(pollTimer.current); };
  }, [historyLoaded, pollMessages]);

  // ── 4. Send text message ──────────────────────────────────────────────────
  const sendMessage = useCallback(async () => {
    const text = draft.trim();
    if (!text || !myUsername) return;
    setSending(true);
    setError(null);

    const tempId = `local-${Date.now()}`;
    const now = Date.now();
    const outgoing: GroupDisplayMessage = { id: tempId, type: 'sent', text, status: 'sent', timestamp: now };
    setMessages((prev) => [...prev, outgoing]);
    setDraft('');
    seenIds.current.add(tempId);

    await ChatStorage.appendMessage(groupStorageKey(roomId), 'room', {
      id: tempId, type: 'sent', text, status: 'sent', timestamp: now,
    });

    try {
      await EjabberdChatService.sendGroupMessage(myUsername, roomId, text);
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, status: 'delivered' } : m)));
      await ChatStorage.updateMessageStatus(groupStorageKey(roomId), 'room', tempId, 'delivered');
    } catch (e: any) {
      console.error('[useGroupChat] Send error:', e);
      setError('Message failed. Please try again.');
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, status: 'failed' } : m)));
      await ChatStorage.updateMessageStatus(groupStorageKey(roomId), 'room', tempId, 'failed');
    } finally {
      setSending(false);
    }
  }, [draft, myUsername, roomId]);

  return {
    messages,
    draft,
    setDraft,
    sendMessage,
    sending,
    connected,
    error,
    myUsername,
  };
}
