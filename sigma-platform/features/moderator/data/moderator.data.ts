export const moderatorKpis = [
  { id: "queue", label: "Pending Queue", value: "26", delta: "-5%" },
  { id: "resolved", label: "Resolved Today", value: "41", delta: "+12%" },
  { id: "sla", label: "Avg Handle Time", value: "7m", delta: "-9%" },
  { id: "escalated", label: "Escalated", value: "4", delta: "+1" },
];

export const moderatorQueue = [
  { id: "Q-1902", type: "Report", subject: "Harassment in comments", target: "@alpha", priority: "High", age: "25m" },
  { id: "Q-1898", type: "Post", subject: "Suspicious link sharing", target: "@dealsrush", priority: "Medium", age: "54m" },
  { id: "Q-1893", type: "Profile", subject: "Impersonation complaint", target: "@fake.brand", priority: "Critical", age: "1h 12m" },
];

export const moderationContent = [
  { id: "P-10228", author: "@marketflash", snippet: "limited offer click now", reason: "Spam keywords", risk: "Medium" },
  { id: "P-10195", author: "@throwaway", snippet: "offensive words ...", reason: "Toxic language", risk: "High" },
  { id: "C-77410", author: "@topic_user", snippet: "insulting comment text", reason: "Harassment", risk: "High" },
];

export const moderatorActions = [
  { id: "M-441", actor: "mod_amy", action: "Removed comment C-77410", time: "10:31 AM" },
  { id: "M-438", actor: "mod_raj", action: "Escalated report Q-1893", time: "9:58 AM" },
  { id: "M-432", actor: "mod_amy", action: "Warned user @marketflash", time: "9:23 AM" },
];
