/**
 * Visual tokens inspired by the classic WhatsApp chat look (teal header, light chat background).
 */
export const WA = {
  headerBg: "#075E54",
  headerText: "#FFFFFF",
  headerSubtle: "rgba(255,255,255,0.75)",
  chatBackground: "#E5DDD5",
  inputBarBg: "#F0F0F0",
  inputFieldBg: "#FFFFFF",
  sentBubble: "#DCF8C5",
  receivedBubble: "#FFFFFF",
  timeSent: "rgba(0,0,0,0.45)",
  timeReceived: "rgba(0,0,0,0.45)",
  tickSingle: "rgba(0,0,0,0.45)",
  tickDouble: "rgba(0,0,0,0.45)",
  tickSeen: "#34B7F1",
  primarySend: "#25D366",
  borderHairline: "rgba(0,0,0,0.08)",
  errorBanner: "#FEF2F2",
};

/** 1:1 chat screen: light bar, green incoming, blue outgoing (reference layout). */
export const ChatRef = {
  statusBar: "dark" as const,
  headerBg: "#FFFFFF",
  headerBorder: "rgba(0,0,0,0.08)",
  headerText: "#000000",
  headerSubtle: "#8E8E93",
  icon: "#007AFF",
  iconMuted: "#3C3C43",
  chatBackground: "#EFEFF4",
  incoming: "#D8E3FF",
  outgoing: "#D8E3FF",
  textPrimary: "#000000",
  timeMeta: "#8E8E93",
  tickSent: "#8E8E8E",
  tickSeen: "#007AFF",
  inputBar: "#F6F6F6",
  inputBorder: "rgba(0,0,0,0.06)",
  inputField: "#FFFFFF",
  sendActive: "#007AFF",
  sendDisabled: "rgba(0,122,255,0.35)",
  datePill: "rgba(0,0,0,0.05)",
  dateText: "#8E8E8E",
  avatarStranger: "#C7C7CC",
  errorBanner: "#FEF2F2",
};
