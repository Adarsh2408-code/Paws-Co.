export const adminKpis = [
  { id: "users", label: "Total Users", value: "12,480", delta: "+3.2%" },
  { id: "active", label: "Active Today", value: "2,914", delta: "+1.1%" },
  { id: "reports", label: "Open Reports", value: "38", delta: "-8.6%" },
  { id: "posts", label: "Posts (24h)", value: "1,276", delta: "+4.9%" },
];

export const adminReports = [
  { id: "R-9012", reason: "Harassment", target: "@user_alpha", status: "Open", createdAt: "2h ago", severity: "High" },
  { id: "R-9011", reason: "Spam", target: "@dealsnow", status: "In Review", createdAt: "4h ago", severity: "Medium" },
  { id: "R-9008", reason: "Hate Speech", target: "@topic_user", status: "Escalated", createdAt: "7h ago", severity: "Critical" },
  { id: "R-9001", reason: "Nudity", target: "@profile_099", status: "Resolved", createdAt: "1d ago", severity: "High" },
];

export const moderationPosts = [
  { id: "10231", author: "@luna", excerpt: "Giveaway! Win a free...", risk: "Low", status: "Published" },
  { id: "10228", author: "@marketflash", excerpt: "Limited offer click now...", risk: "Medium", status: "Flagged" },
  { id: "10207", author: "@storyline", excerpt: "Breaking update from...", risk: "Low", status: "Published" },
  { id: "10195", author: "@throwaway", excerpt: "Offensive words ...", risk: "High", status: "Under Review" },
];

export const adminRolesSeed = [
  { name: "Super Admin", users: 1, permissions: "All permissions" },
  { name: "Moderator", users: 8, permissions: "Review reports, moderate content" },
  { name: "Support", users: 5, permissions: "Handle tickets, view user profiles" },
  { name: "Analyst", users: 3, permissions: "Read-only analytics and exports" },
];

export const auditLogs = [
  { id: "A-5541", actor: "admin@sigma.com", action: "Suspended user @throwaway", time: "11:42 AM" },
  { id: "A-5534", actor: "moderator@sigma.com", action: "Resolved report R-9001", time: "10:15 AM" },
  { id: "A-5528", actor: "admin@sigma.com", action: "Updated role permissions", time: "9:22 AM" },
  { id: "A-5510", actor: "support@sigma.com", action: "Reset user password", time: "Yesterday" },
];
