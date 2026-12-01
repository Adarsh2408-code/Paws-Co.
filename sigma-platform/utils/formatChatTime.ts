export function formatChatTime(ts?: number): string {
  if (ts == null || Number.isNaN(ts)) return "";
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}
