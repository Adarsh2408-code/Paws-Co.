import { useEffect, useState } from "react";
import { getChatInfo } from "../services/chatService";
import type { ChatInfoProfile } from "../types/feed.types";

export function useChatInfoData(chatId: string) {
  const [info, setInfo] = useState<ChatInfoProfile | null>(null);

  useEffect(() => {
    void (async () => {
      const data = await getChatInfo(chatId);
      setInfo(data);
    })();
  }, [chatId]);

  return { info };
}
