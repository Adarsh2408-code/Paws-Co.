/** Centered day/time chip, e.g. "Wed, 11:46 AM" */
export function formatChatDateDivider(ts: number): string {
  const d = new Date(ts);
  const w = d.toLocaleDateString(undefined, { weekday: "short" });
  const t = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: true });
  return `${w}, ${t}`;
}

export function isSameCalendarDay(a: number, b: number): boolean {
  const x = new Date(a);
  const y = new Date(b);
  return (
    x.getFullYear() === y.getFullYear() &&
    x.getMonth() === y.getMonth() &&
    x.getDate() === y.getDate()
  );
}
