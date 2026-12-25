import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { borders, colors, radii, spacing, typography } from "../../theme/tokens";
import { Button } from "./Button";

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export function EmptyState({ title, description, actionLabel, onAction, style }: EmptyStateProps) {
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.eyebrow}>Nothing Here Yet</Text>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" style={styles.button} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    borderRadius: radii.sm,
    padding: spacing.xxl,
    alignItems: "center",
    gap: spacing.sm,
  },
  eyebrow: {
    ...typography.eyebrow,
  },
  title: {
    ...typography.title,
    textAlign: "center",
  },
  description: {
    ...typography.body,
    color: colors.mutedInk,
    textAlign: "center",
  },
  button: {
    marginTop: spacing.sm,
  },
});
