import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { borders, colors, radii, spacing } from "../../theme/tokens";
import { Button } from "./Button";

export interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  style?: ViewStyle;
}

export function ErrorBanner({
  message,
  onRetry,
  retryLabel = "Retry",
  style,
}: ErrorBannerProps) {
  return (
    <View style={[styles.container, style]} accessibilityRole="alert">
      <View style={styles.textWrap}>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.message}>{message}</Text>
      </View>
      {onRetry ? (
        <Button label={retryLabel} onPress={onRetry} variant="secondary" size="sm" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    backgroundColor: colors.subtle,
    borderWidth: borders.hairline,
    borderColor: colors.error,
    borderRadius: radii.sm,
    padding: spacing.md,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.error,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  message: {
    fontSize: 13,
    color: colors.primaryInk,
  },
});
