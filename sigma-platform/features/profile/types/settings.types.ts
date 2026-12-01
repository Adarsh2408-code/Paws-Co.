import type { ProfileStackParamList } from "../../../navigation/types";

export type SettingsItemKind = "link" | "toggle" | "destructive";
export type SettingsIconKey =
  | "user"
  | "at"
  | "id"
  | "switch"
  | "lock"
  | "block"
  | "status"
  | "shield"
  | "bell"
  | "mail"
  | "message"
  | "megaphone"
  | "key"
  | "checkShield"
  | "phone"
  | "power"
  | "card"
  | "receipt"
  | "box"
  | "wallet"
  | "graduation"
  | "chart"
  | "download"
  | "sliders"
  | "bag"
  | "calendar"
  | "barChart"
  | "briefcase"
  | "help"
  | "support"
  | "doc"
  | "privacy";

export type SettingsItemConfig = {
  id: string;
  title: string;
  subtitle?: string;
  icon: SettingsIconKey;
  kind: SettingsItemKind;
  routeName?: keyof ProfileStackParamList;
  routeParams?: ProfileStackParamList[keyof ProfileStackParamList];
  toggleKey?: string;
};

export type SettingsSectionConfig = {
  section: string;
  items: SettingsItemConfig[];
};
