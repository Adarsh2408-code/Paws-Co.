import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, EmptyState } from '../../../components/ui';
import { useAuth } from '../../../navigation/AuthContext';
import { useCart } from '../../../services/cartApi';
import { colors, formatPaise, spacing, typography } from '../../../theme/tokens';

export interface CartPlaceholderScreenProps {
  onBrowseCatalog: () => void;
}

export function CartPlaceholderScreen({ onBrowseCatalog }: CartPlaceholderScreenProps) {
  const { isAuthenticated } = useAuth();
  const cartQuery = useCart(isAuthenticated);
  const cart = cartQuery.data;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Cart</Text>
        <Text style={styles.subtitle}>
          {isAuthenticated
            ? 'Synced with your Paws-Co. account'
            : 'Guest cart saved on this device'}
        </Text>

        {!cart || cart.items.length === 0 ? (
          <EmptyState
            title="Your cart is empty"
            message="Explore food, treats, toys, and daily care essentials to get started."
            actionLabel="Browse catalog"
            onAction={onBrowseCatalog}
          />
        ) : (
          <View style={styles.list}>
            {cart.items.map((item) => (
              <Card key={item.id} style={styles.itemCard}>
                <View style={styles.itemRow}>
                  <Text style={styles.itemTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.itemPrice}>{formatPaise(item.lineTotalPaise)}</Text>
                </View>
                <Text style={styles.itemMeta}>Qty: {item.quantity}</Text>
              </Card>
            ))}

            <Card style={styles.summaryCard}>
              <View style={styles.itemRow}>
                <Text style={styles.summaryLabel}>Subtotal ({cart.itemCount} items)</Text>
                <Text style={styles.summaryValue}>{formatPaise(cart.subtotalPaise)}</Text>
              </View>
              <Button
                title="Checkout (Coming in Prompt 9)"
                disabled
                fullWidth
                onPress={() => {}}
              />
            </Card>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: {
    ...typography.title,
  },
  subtitle: {
    ...typography.bodyMuted,
  },
  list: {
    gap: spacing.sm,
  },
  itemCard: {
    gap: spacing.xs,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  itemTitle: {
    ...typography.subheading,
    flex: 1,
  },
  itemPrice: {
    ...typography.subheading,
  },
  itemMeta: {
    ...typography.caption,
  },
  summaryCard: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  summaryLabel: {
    ...typography.body,
  },
  summaryValue: {
    ...typography.heading,
  },
});
