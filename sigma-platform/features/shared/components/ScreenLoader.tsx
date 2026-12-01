import { StyleSheet, Text, View } from "react-native";
import InlineLoader from "./InlineLoader";

type Props = {
  label?: string;
  theme?: "light" | "dark";
};

export default function ScreenLoader({ label = "Loading...", theme = "dark" }: Props) {
  const isDark = theme === "dark";
  return (
    <View style={[styles.container, isDark ? styles.dark : styles.light]}>
      <InlineLoader size="large" color={isDark ? "#FFFFFF" : undefined} />
      <Text style={[styles.label, isDark ? styles.labelDark : styles.labelLight]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  light: { backgroundColor: "#FFFFFF" },
  dark: { backgroundColor: "#000000" },
  label: { fontSize: 14, fontWeight: "600" },
  labelLight: { color: "#64748B" },
  labelDark: { color: "#94A3B8" },
});
