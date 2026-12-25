import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radii, spacing } from '../../theme/tokens';
import { Button } from './Button';

export interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function ErrorBanner({
  message,
  onRetry,
  retryLabel = 'Retry',
  style,
}: ErrorBannerProps) {
  return (
    <View style={[styles.container, style]} accessibilityRole="alert">
      <Text style={styles.message}>{message}</Text>
      {onRetry ? (
        <Button
          title={retryLabel}
          onPress={onRetry}
          variant="outline"
          size="sm"
          style={styles.retryButton}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: spacing.sm,
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: colors.error,
  },
  retryButton: {
    alignSelf: 'flex-start',
    borderColor: colors.error,
  },
});
