/**
 * Message shape for local chat persistence (AsyncStorage and WatermelonDB).
 */
export interface StoredMessage {
  id: string;
  type: "sent" | "received";
  text: string;
  imageUrl?: string;
  status?: "sent" | "delivered" | "seen" | "failed";
  timestamp: number;
  /** Shown in group chat for received messages from others */
  senderLabel?: string;
}
