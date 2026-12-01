/**
 * useEjabberdChat
 * Drives a real-time chat screen against the Ejabberd backend.
 *
 * Supports:
 * - Text messages (send + receive)
 * - Image messages (upload → send URL → render as image)
 * - Local history persistence via ChatStorage
 * - XMPP auto-connect on mount
 * - Polling every 3s for new messages
 *
 * Message protocol:
 * - Image: `[IMAGE]url`
 * - Shared post card: `[POST_SHARE]{...}` (see postShareWire.ts)
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { useIsFocused } from '@react-navigation/native';
import { useAuth } from '../../../navigation/AuthContext';
import EjabberdChatService from '../../../services/EjabberdChatService';
import { isChatControlWireBody } from '../../../utils/chatWireGuards';
import { ChatStorage, type StoredMessage } from '../../../utils/ChatStorage';
import RestAuthService from '../../../services/RestAuthService';
import {
  CHAT_IMAGE_PREFIX,
  POST_SHARE_PREFIX,
  STORY_REPLY_PREFIX,
  parseChatMessageBody,
  type SharedPostCardData,
  type StoryReplyCardData,
} from '../utils/postShareWire';
import { isOneToOneMessageFromPeer } from '../../../utils/xmppJidMatch';

const POLL_INTERVAL_MS = 800;
const TYPING_WIRE_PREFIX = '[TYPING]';
const SEEN_WIRE_PREFIX = '[SEEN]';
const PEER_TYPING_TIMEOUT_MS = 3200;
const LOCAL_TYPING_THROTTLE_MS = 500;

export interface ChatDisplayMessage {
  id: string;
  type: 'sent' | 'received';
  text: string;
  imageUrl?: string;
  postShare?: SharedPostCardData;
  storyReply?: StoryReplyCardData;
  /** Original wire body for retry / resend */
  rawWire?: string;
  status?: 'sent' | 'delivered' | 'seen' | 'failed';
  timestamp?: number;
}

function toDisplay(m: StoredMessage): ChatDisplayMessage {
  if (
    m.imageUrl &&
    !m.text.startsWith(CHAT_IMAGE_PREFIX) &&
    !m.text.startsWith(POST_SHARE_PREFIX) &&
    !m.text.startsWith(STORY_REPLY_PREFIX)
  ) {
    return {
      id: m.id,
      type: m.type,
      text: '📷 Image',
      imageUrl: m.imageUrl,
      status: m.status,
      timestamp: m.timestamp,
    };
  }

  const parsed = parseChatMessageBody(m.text, m.imageUrl);
  return {
    id: m.id,
    type: m.type,
    text: parsed.text,
    imageUrl: parsed.imageUrl,
    postShare: parsed.postShare,
    storyReply: parsed.storyReply,
    rawWire: m.text,
    status: m.status,
    timestamp: m.timestamp,
  };
}

export function useEjabberdChat(recipientProfileId: string, initialOutgoingTexts?: string[]) {
  const { user } = useAuth();
  const isChatScreenFocused = useIsFocused();
  const myUsername = user ? String((user as any).profileId ?? '') : '';

  const [messages, setMessages] = useState<ChatDisplayMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [isPeerTyping, setIsPeerTyping] = useState(false);

  const seenIds = useRef<Set<string>>(new Set());
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const shareAutoSentRef = useRef(false);
  const peerTypingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSignalAtRef = useRef(0);
  const lastSeenSignalAtRef = useRef(0);

  useEffect(() => {
    shareAutoSentRef.current = false;
  }, [recipientProfileId]);

  const sendTypingState = useCallback(
    async (active: boolean) => {
      if (!myUsername) return;
      try {
        await EjabberdChatService.sendMessage({
          fromUsername: myUsername,
          toUsername: recipientProfileId,
          subjects: 'chat',
          message: `${TYPING_WIRE_PREFIX}${active ? '1' : '0'}`,
        });
      } catch {
        // Typing state is best-effort only.
      }
    },
    [myUsername, recipientProfileId],
  );

  const setDraftWithTyping = useCallback(
    (nextDraft: string) => {
      setDraft(nextDraft);
      if (nextDraft.trim().length === 0) return;
      const now = Date.now();
      if (now - lastTypingSignalAtRef.current >= LOCAL_TYPING_THROTTLE_MS) {
        lastTypingSignalAtRef.current = now;
        void sendTypingState(true);
      }
    },
    [sendTypingState],
  );

  const sendSeenReceipt = useCallback(async () => {
    if (!myUsername) return;
    const now = Date.now();
    // Throttle read receipts to avoid noisy control traffic.
    if (now - lastSeenSignalAtRef.current < 900) return;
    lastSeenSignalAtRef.current = now;
    try {
      await EjabberdChatService.sendMessage({
        fromUsername: myUsername,
        toUsername: recipientProfileId,
        subjects: 'chat',
        message: `${SEEN_WIRE_PREFIX}${now}`,
      });
    } catch {
      // Read receipts are best-effort only.
    }
  }, [myUsername, recipientProfileId]);

  // ── 1. Load history from local storage ──────────────────────────────────
  useEffect(() => {
    if (!myUsername) return;
    setHistoryLoaded(false);
    let cancelled = false;
    ChatStorage.loadMessages(myUsername, recipientProfileId).then((stored) => {
      if (cancelled) return;
      const pruned = stored.filter((m) => !isChatControlWireBody(m.text));
      if (pruned.length !== stored.length) {
        void ChatStorage.saveMessages(myUsername, recipientProfileId, pruned);
        pruned.forEach((m) => seenIds.current.add(m.id));
        setMessages(pruned.map(toDisplay));
      } else {
        stored.forEach((m) => seenIds.current.add(m.id));
        setMessages(stored.map(toDisplay));
      }
      setHistoryLoaded(true);
    });
    return () => { cancelled = true; };
  }, [myUsername, recipientProfileId]);

  // ── 2. Auto-connect XMPP listener ────────────────────────────────────────
  useEffect(() => {
    if (!myUsername || !historyLoaded) return;
    let cancelled = false;
    const connect = async () => {
      try {
        await RestAuthService.connectEjabberd(myUsername, myUsername);
        if (!cancelled) setConnected(true);
      } catch (e) {
        console.warn('[useEjabberdChat] XMPP connect failed:', e);
        if (!cancelled) setConnected(true); // still try polling
      }
    };
    void connect();
    return () => { cancelled = true; };
  }, [myUsername, historyLoaded]);

  // ── 3. Poll for received messages ────────────────────────────────────────
  const pollMessages = useCallback(async () => {
    if (!myUsername || !isChatScreenFocused) return;
    try {
      const raw = await EjabberdChatService.getReceivedMessages();
      if (!Array.isArray(raw) || raw.length === 0) return;

      const fromRecipient = raw.filter((m: any) => {
        const from = m.from ?? m.From ?? m.sender ?? m.Sender ?? '';
        return isOneToOneMessageFromPeer(from, recipientProfileId);
      });
      if (
        typeof __DEV__ !== 'undefined' &&
        __DEV__ &&
        raw.length > 0 &&
        fromRecipient.length === 0
      ) {
        const sample = raw[0] as Record<string, unknown>;
        console.warn(
          '[useEjabberdChat] Server returned',
          raw.length,
          'message(s) but none matched peer',
          recipientProfileId,
          'sample from=',
          sample?.from ?? sample?.From,
        );
      }

      const newMsgs: ChatDisplayMessage[] = [];
      let shouldSendSeenReceipt = false;
      for (const m of fromRecipient) {
        const id = m.id ?? m.Id ?? m.messageId ?? `recv-${Date.now()}-${Math.random()}`;
        if (seenIds.current.has(id)) continue;
        seenIds.current.add(id);

        const rawBody = m.body ?? m.Body ?? m.message ?? m.Message ?? m.content ?? '';
        if (!rawBody) continue;
        if (typeof rawBody === 'string' && rawBody.trimStart().startsWith(TYPING_WIRE_PREFIX)) {
          const typingActive = rawBody.trim() === `${TYPING_WIRE_PREFIX}1`;
          if (typingActive) {
            setIsPeerTyping(true);
            if (peerTypingTimer.current != null) clearTimeout(peerTypingTimer.current);
            peerTypingTimer.current = setTimeout(() => setIsPeerTyping(false), PEER_TYPING_TIMEOUT_MS);
          } else {
            if (peerTypingTimer.current != null) clearTimeout(peerTypingTimer.current);
            setIsPeerTyping(false);
          }
          continue;
        }
        if (typeof rawBody === 'string' && rawBody.trimStart().startsWith(SEEN_WIRE_PREFIX)) {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.type === 'sent' && msg.status !== 'failed' ? { ...msg, status: 'seen' } : msg,
            ),
          );
          await ChatStorage.markAllOutgoingAsSeen(myUsername, recipientProfileId);
          continue;
        }
        const parsed = parseChatMessageBody(rawBody);
        const msg: ChatDisplayMessage = {
          id,
          type: 'received',
          text: parsed.text,
          imageUrl: parsed.imageUrl,
          postShare: parsed.postShare,
          storyReply: parsed.storyReply,
          rawWire: rawBody,
          status: 'delivered',
          timestamp: Date.now(),
        };
        newMsgs.push(msg);

        await ChatStorage.appendMessage(myUsername, recipientProfileId, {
          id,
          type: 'received',
          text: rawBody,
          imageUrl: parsed.imageUrl,
          status: 'delivered',
          timestamp: msg.timestamp!,
        });
        shouldSendSeenReceipt = true;
      }

      if (newMsgs.length > 0) {
        setMessages((prev) => [...prev, ...newMsgs]);
      }
      if (shouldSendSeenReceipt) {
        void sendSeenReceipt();
      }
    } catch (e) {
      console.warn('[useEjabberdChat] Polling error:', e);
    }
  }, [myUsername, recipientProfileId, sendSeenReceipt, isChatScreenFocused]);

  useEffect(() => {
    if (!historyLoaded) return;
    void pollMessages();
    pollTimer.current = setInterval(() => void pollMessages(), POLL_INTERVAL_MS);
    return () => { if (pollTimer.current != null) clearInterval(pollTimer.current); };
  }, [historyLoaded, pollMessages]);

  // When opening an existing chat, send one seen receipt if we already have received messages.
  useEffect(() => {
    if (!historyLoaded || messages.length === 0) return;
    const hasReceived = messages.some((m) => m.type === 'received');
    if (!hasReceived) return;
    void sendSeenReceipt();
  }, [historyLoaded, messages, sendSeenReceipt]);

  // ── 4. Send one text body (supports [IMAGE]url for shared media) ─────────
  const postOutgoingText = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || !myUsername) return;

      const tempId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const now = Date.now();
      const parsed = parseChatMessageBody(text);
      const outgoing: ChatDisplayMessage = {
        id: tempId,
        type: 'sent',
        text: parsed.text,
        imageUrl: parsed.imageUrl,
        postShare: parsed.postShare,
        storyReply: parsed.storyReply,
        rawWire: text,
        status: 'sent',
        timestamp: now,
      };
      setMessages((prev) => [...prev, outgoing]);
      seenIds.current.add(tempId);
      await ChatStorage.appendMessage(myUsername, recipientProfileId, {
        id: tempId,
        type: 'sent',
        text,
        imageUrl: parsed.imageUrl,
        status: 'sent',
        timestamp: now,
      });

      try {
        await EjabberdChatService.sendMessage({
          fromUsername: myUsername,
          toUsername: recipientProfileId,
          subjects: 'chat',
          message: text,
        });
        setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, status: 'delivered' } : m)));
        await ChatStorage.updateMessageStatus(myUsername, recipientProfileId, tempId, 'delivered');
      } catch (e: unknown) {
        console.error('[useEjabberdChat] Send error:', e);
        setError('Message failed. Tap ⚠ to retry.');
        setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, status: 'failed' } : m)));
        await ChatStorage.updateMessageStatus(myUsername, recipientProfileId, tempId, 'failed');
      }
    },
    [myUsername, recipientProfileId],
  );

  const sendMessage = useCallback(async () => {
    const text = draft.trim();
    if (!text || !myUsername) return;
    setSending(true);
    setError(null);
    setDraft('');
    try {
      await postOutgoingText(text);
    } finally {
      setSending(false);
    }
  }, [draft, myUsername, postOutgoingText]);

  // ── 4b. Share-to-chat: send prefilled messages once history is ready ─────
  useEffect(() => {
    const lines = initialOutgoingTexts;
    if (!lines?.length || shareAutoSentRef.current || !myUsername || !historyLoaded) return;
    shareAutoSentRef.current = true;
    setSending(true);
    setError(null);
    void (async () => {
      try {
        for (const line of lines) {
          await postOutgoingText(line);
        }
      } finally {
        setSending(false);
      }
    })();
  }, [myUsername, historyLoaded, initialOutgoingTexts, postOutgoingText]);

  // ── 5. Pick and send image ───────────────────────────────────────────────
  const myUserName = user ? (user as any).profileId : '';

  const pickAndSendImage = useCallback(async () => {
    if (!myUserName) return;

    // Request permission
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setError('Photo library permission is required to send images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) return;

    const asset = result.assets[0];
    const uri = asset.uri;
    const fileName = asset.fileName ?? `chat-image-${Date.now()}.jpg`;
    const mimeType = asset.mimeType ?? 'image/jpeg';

    setUploadingImage(true);
    setError(null);

    // Optimistic placeholder
    const tempId = `img-local-${Date.now()}`;
    const now = Date.now();
    const placeholder: ChatDisplayMessage = {
      id: tempId,
      type: 'sent',
      text: '📷 Sending image…',
      status: 'sent',
      timestamp: now,
    };
    setMessages((prev) => [...prev, placeholder]);
    seenIds.current.add(tempId);

    console.log(`[pickAndSendImage] Sending from ${myUserName} to ${recipientProfileId}`);

    try {
      const imageUrl = await EjabberdChatService.sendImage({
        fromUsername: String(myUserName),
        toUsername: String(recipientProfileId),
        imageUri: uri,
        fileName,
        mimeType,
      });

      // Replace placeholder with real image message
      const imageMsg: ChatDisplayMessage = {
        id: tempId,
        type: 'sent',
        text: '📷 Image',
        imageUrl,
        status: 'delivered',
        timestamp: now,
      };
      setMessages((prev) => prev.map((m) => (m.id === tempId ? imageMsg : m)));
      await ChatStorage.appendMessage(myUsername, recipientProfileId, {
        id: tempId,
        type: 'sent',
        text: '📷 Image',
        imageUrl,
        status: 'delivered',
        timestamp: now,
      });
    } catch (e: any) {
      console.error('[useEjabberdChat] Image upload error:', e);
      setError('Failed to send image.');
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, text: '📷 Failed', status: 'failed' } : m)));
    } finally {
      setUploadingImage(false);
    }
  }, [myUsername, recipientProfileId, myUserName]);

  // ── 6. Retry failed message ───────────────────────────────────────────────
  const retryMessage = useCallback((messageId: string) => {
    const msg = messages.find((m) => m.id === messageId);
    if (!msg || msg.status !== 'failed') return;
    setDraft(msg.rawWire ?? msg.text);
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
    seenIds.current.delete(messageId);
  }, [messages]);

  /** Remove your own message locally (WhatsApp-style “delete for me”). */
  const deleteMyMessage = useCallback(
    async (messageId: string) => {
      if (!myUsername) return;
      setMessages((prev) => prev.filter((m) => !(m.id === messageId && m.type === 'sent')));
      seenIds.current.delete(messageId);
      try {
        await ChatStorage.deleteMessage(myUsername, recipientProfileId, messageId);
      } catch (e) {
        console.warn('[useEjabberdChat] deleteMessage storage error:', e);
      }
    },
    [myUsername, recipientProfileId],
  );

  useEffect(() => {
    return () => {
      if (peerTypingTimer.current != null) clearTimeout(peerTypingTimer.current);
    };
  }, []);

  return {
    messages,
    draft,
    setDraft: setDraftWithTyping,
    sendMessage,
    pickAndSendImage,
    retryMessage,
    deleteMyMessage,
    sending,
    uploadingImage,
    connected,
    isPeerTyping,
    error,
    myUsername,
  };
}
