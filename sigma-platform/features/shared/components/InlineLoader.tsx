import { ActivityIndicator, StyleSheet, View } from "react-native";

type Props = {
  size?: "small" | "large";
  color?: string;
};

export default function InlineLoader({ size = "small", color = "#2563EB" }: Props) {
  return (
    <View style={styles.wrap}>
      <ActivityIndicator size={size} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center", paddingVertical: 6 },
});
