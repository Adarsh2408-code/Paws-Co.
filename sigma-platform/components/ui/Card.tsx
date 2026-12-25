import { StyleSheet, View, type ViewProps, type ViewStyle } from "react-native";
import { borders, colors, radii, spacing } from "../../theme/tokens";

export interface CardProps extends ViewProps {
  padded?: boolean;
  subtle?: boolean;
  style?: ViewStyle;
}

export function Card({ padded = true, subtle = false, style, children, ...rest }: CardProps) {
  return (
    <View
      {...rest}
      style={[
        styles.card,
        subtle && styles.subtle,
        padded && styles.padded,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    borderRadius: radii.sm,
  },
  subtle: {
    backgroundColor: colors.subtle,
  },
  padded: {
    padding: spacing.lg,
  },
});
