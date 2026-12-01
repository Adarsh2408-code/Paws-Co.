import { StyleSheet, Text, View } from "react-native";

type Props = {
  title: string;
  subtitle?: string;
};

export default function AuthBrandHeader({ title, subtitle }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.brand}>Sigma</Text>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: 6 },
  brand: { fontSize: 34, fontWeight: "900", color: "#1A1C1C", letterSpacing: -1, fontStyle: "italic" },
  title: { fontSize: 28, fontWeight: "800", color: "#1A1C1C", letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: "#3F4752", textAlign: "center" },
});
