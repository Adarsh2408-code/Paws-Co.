import { Pressable, StyleSheet, Text, View } from "react-native";
import SettingsIcon from "./SettingsIcon";
import type { SettingsItemConfig } from "../types/settings.types";

type Props = {
  item: SettingsItemConfig;
  onPress?: () => void;
};

export default function SettingsItem({ item, onPress }: Props) {
  const destructive = item.kind === "destructive";

  return (
    <Pressable style={styles.row} onPress={onPress}>
      <SettingsIcon name={item.icon} destructive={destructive} />
      <View style={styles.copy}>
        <Text style={[styles.title, destructive && styles.titleDanger]}>{item.title}</Text>
        {item.subtitle ? <Text style={styles.subtitle}>{item.subtitle}</Text> : null}
      </View>
      <Text style={[styles.arrow, destructive && styles.titleDanger]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  copy: { flex: 1, gap: 2 },
  title: { fontSize: 14, color: "#1A1C1C", fontWeight: "600" },
  titleDanger: { color: "#B91C1C" },
  subtitle: { fontSize: 12, color: "#6B7280" },
  arrow: { fontSize: 20, color: "#94A3B8", marginLeft: 6 },
});
