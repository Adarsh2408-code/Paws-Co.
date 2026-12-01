/** Stable highlight color for a sender id / label in group chats. */
const PALETTE = [
  "#007AFF",
  "#34C759",
  "#FF9500",
  "#AF52DE",
  "#FF2D55",
  "#5AC8FA",
  "#FF9F0A",
  "#30B0C7",
  "#FF6482",
  "#64D2FF",
];

export function colorForSenderKey(key: string): string {
  if (!key || !key.trim()) return "#8E8E93";
  let h = 0;
  for (let i = 0; i < key.length; i += 1) {
    h = (h + key.charCodeAt(i) * (i + 7)) | 0;
  }
  return PALETTE[Math.abs(h) % PALETTE.length];
}
