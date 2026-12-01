import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  message: string;
  onRetry: () => void;
};

export default function ErrorState({ message, onRetry }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.message}>{message}</Text>
      <Pressable style={styles.retry} onPress={onRetry}>
        <Text style={styles.retryText}>Retry</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center", paddingVertical: 24, paddingHorizontal: 20, gap: 8 },
  title: { fontSize: 18, fontWeight: "800", color: "#991B1B" },
  message: { fontSize: 14, color: "#7F1D1D", textAlign: "center", lineHeight: 20 },
  retry: { marginTop: 6, borderRadius: 10, backgroundColor: "#DC2626", paddingHorizontal: 14, paddingVertical: 10 },
  retryText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
