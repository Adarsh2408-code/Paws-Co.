import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { borders, colors, radii, spacing } from "../../theme/tokens";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "error";

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  style?: ViewStyle;
}

const TONE_COLOR: Record<BadgeTone, string> = {
  neutral: colors.mutedInk,
  accent: colors.accent,
  success: colors.success,
  warning: colors.warning,
  error: colors.error,
};

export function Badge({ label, tone = "neutral", style }: BadgeProps) {
  const toneColor = TONE_COLOR[tone];
  return (
    <View style={[styles.badge, { borderColor: toneColor }, style]}>
      <Text style={[styles.text, { color: toneColor }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderWidth: borders.hairline,
    borderRadius: radii.sm,
    backgroundColor: colors.subtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  text: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
});
