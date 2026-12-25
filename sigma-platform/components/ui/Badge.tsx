import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radii, spacing } from '../../theme/tokens';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'error' | 'primary';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  style?: StyleProp<ViewStyle>;
}

export function Badge({ label, tone = 'neutral', style }: BadgeProps) {
  return (
    <View style={[styles.base, styles[`tone_${tone}`], style]}>
      <Text style={[styles.label, styles[`label_${tone}`]]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radii.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  tone_neutral: {
    backgroundColor: colors.subtle,
    borderColor: colors.border,
  },
  label_neutral: {
    color: colors.mutedInk,
  },
  tone_accent: {
    backgroundColor: colors.surface,
    borderColor: colors.accent,
  },
  label_accent: {
    color: colors.accent,
  },
  tone_success: {
    backgroundColor: colors.surface,
    borderColor: colors.success,
  },
  label_success: {
    color: colors.success,
  },
  tone_warning: {
    backgroundColor: colors.surface,
    borderColor: colors.warning,
  },
  label_warning: {
    color: colors.warning,
  },
  tone_error: {
    backgroundColor: colors.surface,
    borderColor: colors.error,
  },
  label_error: {
    color: colors.error,
  },
  tone_primary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  label_primary: {
    color: colors.surface,
  },
});
