import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  icon?: string;
  title: string;
  description: string;
  action?: {
    label: string;
    onPress: () => void;
  };
};

export default function EmptyState({ icon = "○", title, description, action }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {action ? (
        <Pressable style={styles.cta} onPress={action.onPress}>
          <Text style={styles.ctaText}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center", paddingVertical: 28, paddingHorizontal: 20, gap: 8 },
  icon: { fontSize: 34 },
  title: { fontSize: 18, fontWeight: "800", color: "#0F172A", textAlign: "center" },
  description: { fontSize: 14, color: "#64748B", lineHeight: 20, textAlign: "center" },
  cta: { marginTop: 8, backgroundColor: "#2563EB", borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14 },
  ctaText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
