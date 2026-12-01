/**
 * stable key: same pair regardless of argument order? Current implementation uses
 * (myId, recipientId) order in the name — do not change without migrating stored keys.
 */
export function getChatKey(myId: string, recipientId: string): string {
  return `chat_history_${myId}_${recipientId}`;
}
