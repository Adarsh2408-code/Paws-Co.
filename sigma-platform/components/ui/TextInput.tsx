import {
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  View,
  type TextInputProps as RNTextInputProps,
  type ViewStyle,
} from "react-native";
import { borders, colors, radii, spacing, touchTarget, typography } from "../../theme/tokens";

export interface TextInputProps extends RNTextInputProps {
  label?: string;
  error?: string | null;
  containerStyle?: ViewStyle;
}

export function TextInput({ label, error, containerStyle, style, ...rest }: TextInputProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <RNTextInput
        placeholderTextColor={colors.mutedInk}
        {...rest}
        style={[
          styles.input,
          error ? styles.inputError : undefined,
          style,
        ]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  label: {
    ...typography.label,
  },
  input: {
    minHeight: touchTarget.minHeight,
    backgroundColor: colors.canvas,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    borderRadius: radii.sm,
    color: colors.primaryInk,
    fontSize: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  inputError: {
    borderColor: colors.error,
  },
  error: {
    fontSize: 12,
    color: colors.error,
  },
});
