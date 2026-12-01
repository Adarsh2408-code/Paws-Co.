import type { ChatMessage, Conversation } from "../types/feed.types";

export const conversations: Conversation[] = [
  { id: "julian_v", username: "julian_v", displayName: "Julian Vega", lastMessage: "Sent you a photo", time: "2m", online: true },
  { id: "elara_m", username: "elara.m", displayName: "Elara Moss", lastMessage: "That sounds like a great...", time: "1h" },
  { id: "marcus_k", username: "marcus_k", displayName: "Marcus K", lastMessage: "Liked a message", time: "3h" },
  { id: "sasha_v", username: "sasha.v", displayName: "Sasha V", lastMessage: "Shared a post", time: "5h" },
  { id: "liam_smith", username: "liam_smith", displayName: "Liam Smith", lastMessage: "See you tomorrow at 9", time: "1d" },
];

const defaultThread: ChatMessage[] = [
  { id: "m1", type: "received", text: "Yo! You see that shoot we just dropped?" },
  { id: "m2", type: "received", text: "The lighting in the studio was actually insane that day lol." },
  { id: "m3", type: "sent", text: "The edge-to-edge stuff looks so clean." },
  { id: "m4", type: "sent", text: "Who did the typography? It hits different." },
  {
    id: "m5",
    type: "imageCard",
    text: "Marcus sent this over as a reference. Tonal layering is key.",
    image: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?q=80&w=900&auto=format&fit=crop",
  },
  { id: "m6", type: "locationCard", text: "Studio 42 - Creative Hub\nMeet here at 2 PM?" },
];

export const chatThreadsById: Record<string, ChatMessage[]> = {
  julian_v: defaultThread,
  elara_m: defaultThread,
  marcus_k: defaultThread,
  sasha_v: defaultThread,
  liam_smith: defaultThread,
};
