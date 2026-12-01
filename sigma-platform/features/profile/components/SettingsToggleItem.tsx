import { StyleSheet, Switch, Text, View } from "react-native";
import SettingsIcon from "./SettingsIcon";
import type { SettingsItemConfig } from "../types/settings.types";

type Props = {
  item: SettingsItemConfig;
  value: boolean;
  onValueChange: (next: boolean) => void;
};

export default function SettingsToggleItem({ item, value, onValueChange }: Props) {
  return (
    <View style={styles.row}>
      <SettingsIcon name={item.icon} />
      <View style={styles.copy}>
        <Text style={styles.title}>{item.title}</Text>
        {item.subtitle ? <Text style={styles.subtitle}>{item.subtitle}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: "#D1D5DB", true: "#93C5FD" }}
        thumbColor={value ? "#0061A3" : "#FFFFFF"}
      />
    </View>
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
  subtitle: { fontSize: 12, color: "#6B7280" },
});
