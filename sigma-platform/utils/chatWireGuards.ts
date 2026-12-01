/**
 * Ejabberd control payloads that must never appear as visible chat text.
 * Kept in sync with useEjabberdChat wire prefixes.
 */
export function isChatControlWireBody(text: string | undefined | null): boolean {
  if (text == null || typeof text !== "string") return false;
  const t = text.trimStart();
  return t.startsWith("[TYPING]") || t.startsWith("[SEEN]");
}
