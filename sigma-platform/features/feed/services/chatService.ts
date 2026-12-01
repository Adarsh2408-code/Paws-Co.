import { chatThreadsById, conversations } from "../data/chat.data";
import { chatInfoById } from "../data/chatInfo.data";
import { defaultSelectedGroupContactIds, newGroupContacts } from "../data/newGroup.data";
import { followingContacts, suggestedContacts } from "../data/startConversation.data";
import type { ChatInfoProfile, ChatMessage, Conversation, GroupContact, StartConversationContact } from "../types/feed.types";

export async function getConversations(): Promise<Conversation[]> {
  return Promise.resolve(conversations);
}

export async function getChatById(chatId: string): Promise<Conversation | null> {
  const found = conversations.find((item) => item.id === chatId) ?? null;
  return Promise.resolve(found);
}

export async function getChatMessages(chatId: string): Promise<ChatMessage[]> {
  return Promise.resolve(chatThreadsById[chatId] ?? []);
}

export async function getSuggestedContacts(): Promise<StartConversationContact[]> {
  return Promise.resolve(suggestedContacts);
}

export async function getFollowingContacts(): Promise<StartConversationContact[]> {
  return Promise.resolve(followingContacts);
}

export async function getNewGroupContacts(): Promise<GroupContact[]> {
  return Promise.resolve(newGroupContacts);
}

export async function getDefaultSelectedGroupContactIds(): Promise<string[]> {
  return Promise.resolve(defaultSelectedGroupContactIds);
}

export async function getChatInfo(chatId: string): Promise<ChatInfoProfile> {
  const base = chatInfoById[chatId] ?? chatInfoById.default;
  const chat = conversations.find((item) => item.id === chatId);
  if (!chat) return Promise.resolve(base);
  return Promise.resolve({
    ...base,
    chatId,
    name: chat.displayName,
    username: `@${chat.username.replace("@", "")}`,
    status: chat.online ? "Active now" : "Recently active",
  });
}
