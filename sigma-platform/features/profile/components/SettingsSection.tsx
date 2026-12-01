import { StyleSheet, Text, View } from "react-native";
import SettingsItem from "./SettingsItem";
import SettingsToggleItem from "./SettingsToggleItem";
import type { SettingsItemConfig } from "../types/settings.types";

type Props = {
  title: string;
  items: SettingsItemConfig[];
  toggles: Record<string, boolean>;
  onPressItem: (item: SettingsItemConfig) => void;
  onToggle: (key: string, next: boolean) => void;
};

export default function SettingsSection({ title, items, toggles, onPressItem, onToggle }: Props) {
  return (
    <View style={styles.sectionWrap}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <View key={item.id}>
              {item.kind === "toggle" && item.toggleKey ? (
                <SettingsToggleItem item={item} value={!!toggles[item.toggleKey]} onValueChange={(next) => onToggle(item.toggleKey!, next)} />
              ) : (
                <SettingsItem item={item} onPress={() => onPressItem(item)} />
              )}
              {!isLast ? <View style={styles.divider} /> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrap: { marginBottom: 16 },
  sectionTitle: {
    marginBottom: 8,
    paddingHorizontal: 16,
    fontSize: 12,
    fontWeight: "800",
    color: "#707884",
    letterSpacing: 1.1,
    textTransform: "uppercase",
  },
  card: {
    marginHorizontal: 12,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(191,199,212,0.28)",
    overflow: "hidden",
  },
  divider: { height: 1, backgroundColor: "#F1F5F9", marginLeft: 60 },
});
