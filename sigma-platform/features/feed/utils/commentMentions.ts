export type MentionRange = {
  start: number;
  end: number;
  query: string;
};

/**
 * Finds an active @mention token at the current cursor position.
 * Example: "hello @jo" -> query "jo".
 */
export function getActiveMentionAtCursor(text: string, cursor: number): MentionRange | null {
  const safeCursor = Math.max(0, Math.min(cursor, text.length));
  const beforeCursor = text.slice(0, safeCursor);
  const match = /(^|[\s\n])@([a-zA-Z0-9._]*)$/.exec(beforeCursor);
  if (!match) return null;

  const query = match[2] ?? "";
  const end = safeCursor;
  const start = end - query.length - 1;
  if (start < 0) return null;

  return { start, end, query };
}

export function applyMentionToText(text: string, range: MentionRange, username: string): {
  text: string;
  cursor: number;
} {
  const mention = `@${username} `;
  const nextText = `${text.slice(0, range.start)}${mention}${text.slice(range.end)}`;
  const cursor = range.start + mention.length;
  return { text: nextText, cursor };
}
