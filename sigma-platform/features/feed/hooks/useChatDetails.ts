import { useEffect, useState } from "react";
import { getChatById, getChatMessages } from "../services/chatService";
import type { ChatMessage, Conversation } from "../types/feed.types";

export function useChatDetails(chatId: string) {
  const [chat, setChat] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const [chatData, messageData] = await Promise.all([getChatById(chatId), getChatMessages(chatId)]);
      setChat(chatData);
      setMessages(messageData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load chat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, [chatId]);

  const sendMessage = () => {
    const text = draft.trim();
    if (!text) return;
    setMessages((prev) => [...prev, { id: `local-${Date.now()}`, type: "sent", text, status: "sent" } as ChatMessage & { status: "sent" }]);
    setDraft("");
    setTyping(true);
    setTimeout(() => setTyping(false), 1400);
  };

  return { chat, messages, draft, setDraft, sendMessage, loading, error, refresh, typing };
}
