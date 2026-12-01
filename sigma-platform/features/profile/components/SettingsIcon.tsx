import { StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";
import type { SettingsIconKey } from "../types/settings.types";

const iconMap: Record<SettingsIconKey, string> = {
  user: `<svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z" fill="#334155"/></svg>`,
  at: `<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 0 6.6 12.5l-1.6-.9A6 6 0 1 1 18 12v.7c0 1-.6 1.8-1.4 1.8-.7 0-1.1-.5-1.1-1.2V9h-2v.8A3.5 3.5 0 1 0 15 13.2v.3c0 1.8 1.2 3 3 3 2.1 0 4-1.8 4-4.8V12A10 10 0 1 0 12 22" fill="#334155"/></svg>`,
  id: `<svg viewBox="0 0 24 24"><path d="M3 5h18v14H3V5Zm2 2v10h14V7H5Zm2 2h5v2H7V9Zm0 4h7v2H7v-2Zm9-4h2v6h-2V9Z" fill="#334155"/></svg>`,
  switch: `<svg viewBox="0 0 24 24"><path d="M7 7h11l-2.5-2.5L17 3l5 5-5 5-1.5-1.5L18 9H7V7Zm10 10H6l2.5 2.5L7 21l-5-5 5-5 1.5 1.5L6 15h11v2Z" fill="#334155"/></svg>`,
  lock: `<svg viewBox="0 0 24 24"><path d="M6 10h12v10H6V10Zm2 2v6h8v-6H8Zm1-2V7a3 3 0 0 1 6 0v3h2V7a5 5 0 0 0-10 0v3h2Z" fill="#334155"/></svg>`,
  block: `<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 0 1 5.6 13.7L6.3 6.4A7.9 7.9 0 0 1 12 4Zm-5.6 2.3 11.3 11.3A8 8 0 0 1 6.4 6.3Z" fill="#334155"/></svg>`,
  status: `<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-6-6V4Z" fill="#334155"/></svg>`,
  shield: `<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5.2 3.4 10 8 11 4.6-1 8-5.8 8-11V5l-8-3Zm0 2.1 6 2.2V11c0 4.2-2.6 8.1-6 9.1-3.4-1-6-4.9-6-9.1V6.3l6-2.2Z" fill="#334155"/></svg>`,
  bell: `<svg viewBox="0 0 24 24"><path d="M12 22a2.5 2.5 0 0 0 2.4-2H9.6A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 1 0-14 0v5l-2 2v1h18v-1l-2-2Z" fill="#334155"/></svg>`,
  mail: `<svg viewBox="0 0 24 24"><path d="M3 6h18v12H3V6Zm2 2v.3l7 4.7 7-4.7V8l-7 4.7L5 8Z" fill="#334155"/></svg>`,
  message: `<svg viewBox="0 0 24 24"><path d="M4 4h16v12H7l-3 3V4Zm2 2v8.2L6.2 14H18V6H6Z" fill="#334155"/></svg>`,
  megaphone: `<svg viewBox="0 0 24 24"><path d="M3 10v4h4l5 4V6L7 10H3Zm11.5-2.5v9h2V7.5h-2Zm3 1.5v6h2V9h-2Z" fill="#334155"/></svg>`,
  key: `<svg viewBox="0 0 24 24"><path d="M7 14a5 5 0 1 1 4.9-6H22v3h-2v2h-2v2h-3.1A5 5 0 0 1 7 14Zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" fill="#334155"/></svg>`,
  checkShield: `<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5.2 3.4 10 8 11 4.6-1 8-5.8 8-11V5l-8-3Zm-1 13-3-3 1.4-1.4 1.6 1.6 3.6-3.6L16 10l-5 5Z" fill="#334155"/></svg>`,
  phone: `<svg viewBox="0 0 24 24"><path d="M17 1H7v22h10V1Zm-2 18H9v-2h6v2Z" fill="#334155"/></svg>`,
  power: `<svg viewBox="0 0 24 24"><path d="M13 3h-2v10h2V3Zm-1 19A9 9 0 0 1 6 6.3l1.4 1.4A7 7 0 1 0 16.6 7.7L18 6.3A9 9 0 0 1 12 22Z" fill="#334155"/></svg>`,
  card: `<svg viewBox="0 0 24 24"><path d="M3 6h18v12H3V6Zm2 4h14V8H5v2Zm0 6h6v-2H5v2Z" fill="#334155"/></svg>`,
  receipt: `<svg viewBox="0 0 24 24"><path d="M6 2h12v20l-2-1.5L14 22l-2-1.5L10 22l-2-1.5L6 22V2Zm3 5v2h6V7H9Zm0 4v2h6v-2H9Z" fill="#334155"/></svg>`,
  box: `<svg viewBox="0 0 24 24"><path d="M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.2 6.7 3.7L12 11.6 5.3 7.9 12 4.2Zm-7 5.4 6 3.3v6.5l-6-3.3V9.6Zm14 0v6.5l-6 3.3v-6.5l6-3.3Z" fill="#334155"/></svg>`,
  wallet: `<svg viewBox="0 0 24 24"><path d="M2 7a3 3 0 0 1 3-3h14v3H5a1 1 0 0 0 0 2h17v10H5a3 3 0 0 1-3-3V7Zm16 7h2v-2h-2v2Z" fill="#334155"/></svg>`,
  graduation: `<svg viewBox="0 0 24 24"><path d="m12 3 10 5-10 5L2 8l10-5Zm-6 8.5V15c0 1.9 2.7 3.5 6 3.5s6-1.6 6-3.5v-3.5l-6 3-6-3Z" fill="#334155"/></svg>`,
  chart: `<svg viewBox="0 0 24 24"><path d="M4 20h16v-2H4v2Zm2-4h2v-6H6v6Zm5 0h2V6h-2v10Zm5 0h2v-8h-2v8Z" fill="#334155"/></svg>`,
  download: `<svg viewBox="0 0 24 24"><path d="M11 3h2v9l3-3 1.4 1.4L12 16l-5.4-5.6L8 9l3 3V3ZM4 19h16v2H4v-2Z" fill="#334155"/></svg>`,
  sliders: `<svg viewBox="0 0 24 24"><path d="M10 6h10V4H10v2ZM4 4h4v2H4V4Zm8 8h8v-2h-8v2ZM4 10h6v2H4v-2Zm10 8h6v-2h-6v2ZM4 16h8v2H4v-2Z" fill="#334155"/></svg>`,
  bag: `<svg viewBox="0 0 24 24"><path d="M6 7h12l1 13H5L6 7Zm4-3a2 2 0 1 1 4 0v2h2V4a4 4 0 1 0-8 0v2h2V4Z" fill="#334155"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24"><path d="M7 2h2v2h6V2h2v2h3v18H4V4h3V2Zm11 8H6v10h12V10Z" fill="#334155"/></svg>`,
  barChart: `<svg viewBox="0 0 24 24"><path d="M5 20h14v-2H5v2Zm1-4h3V8H6v8Zm5 0h3V4h-3v12Zm5 0h3v-6h-3v6Z" fill="#334155"/></svg>`,
  briefcase: `<svg viewBox="0 0 24 24"><path d="M9 4h6v2h5v14H4V6h5V4Zm2 2h2V6h-2v0Zm-5 5v7h12v-7h-4v1h-4v-1H6Z" fill="#334155"/></svg>`,
  help: `<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 15h-1.5v-1.5H12V17Zm2.1-6.2-.7.7c-.6.6-.9 1.1-.9 2h-1.5v-.4c0-.8.3-1.6.9-2.2l1-.9a1.8 1.8 0 1 0-3-1.3H8.4a3.3 3.3 0 1 1 5.7 2.1Z" fill="#334155"/></svg>`,
  support: `<svg viewBox="0 0 24 24"><path d="M12 3a8 8 0 0 0-8 8v3h2v-3a6 6 0 0 1 12 0v3h2v-3a8 8 0 0 0-8-8Zm-5 9h2v5H7v-5Zm8 0h2v5h-2v-5Zm-7 8h8v2H8v-2Z" fill="#334155"/></svg>`,
  doc: `<svg viewBox="0 0 24 24"><path d="M6 2h9l5 5v15H6V2Zm8 1.5V8h4.5L14 3.5ZM9 12h6v2H9v-2Zm0 4h6v2H9v-2Z" fill="#334155"/></svg>`,
  privacy: `<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5.2 3.4 10 8 11 4.6-1 8-5.8 8-11V5l-8-3Zm0 4a3 3 0 0 1 3 3h-2a1 1 0 1 0-2 0v1h3v6H10v-6h1V9a1 1 0 1 1 2 0h2a3 3 0 0 1-3-3Z" fill="#334155"/></svg>`,
};

type Props = {
  name: SettingsIconKey;
  destructive?: boolean;
  variant?: "light" | "dark";
};

export default function SettingsIcon({ name, destructive, variant = "light" }: Props) {
  const tint = destructive ? "#B91C1C" : variant === "dark" ? "#E5E7EB" : "#334155";
  const xml = iconMap[name].replace(/#334155/g, tint);
  return (
    <View style={[styles.wrap, variant === "dark" && styles.wrapDark, destructive && styles.wrapDanger]}>
      <SvgXml xml={xml} width={18} height={18} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  wrapDark: { backgroundColor: "#1F2937" },
  wrapDanger: { backgroundColor: "#FEF2F2" },
});
