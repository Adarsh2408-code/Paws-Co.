import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Button, Card } from '../../../components/ui';
import { colors, formatPaise, spacing, typography } from '../../../theme/tokens';
import type { CreateOrderResponseDto } from '../../../types/marketplace';

export interface OrderConfirmationScreenProps {
  order: CreateOrderResponseDto;
  onTrackOrder: (orderId: string) => void;
  onContinueShopping: () => void;
}

export function OrderConfirmationScreen({
  order,
  onTrackOrder,
  onContinueShopping,
}: OrderConfirmationScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.heroCard}>
          <Badge label="Order Confirmed" tone="success" />
          <Text style={styles.title}>Thank you for your order</Text>
          <Text style={styles.orderNumber}>Order #{order.orderNumber}</Text>
          <Text style={styles.total}>Total: {formatPaise(order.totalPaise)}</Text>
        </Card>

        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Seller-wise suborders</Text>
          {order.suborders.map((sub) => (
            <View key={sub.id} style={styles.suborderRow}>
              <View style={styles.flex1}>
                <Text style={styles.sellerName}>{sub.sellerName}</Text>
                <Text style={styles.muted}>
                  {sub.itemCount} item{sub.itemCount > 1 ? 's' : ''} · {sub.status}
                </Text>
              </View>
              <Text style={styles.subTotal}>{formatPaise(sub.subtotalPaise)}</Text>
            </View>
          ))}
        </Card>

        <Button
          title="Track order"
          fullWidth
          onPress={() => onTrackOrder(order.orderId)}
        />
        <Button
          title="Continue shopping"
          variant="outline"
          fullWidth
          onPress={onContinueShopping}
        />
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
  heroCard: {
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  title: {
    ...typography.title,
  },
  orderNumber: {
    ...typography.heading,
    color: colors.accent,
  },
  total: {
    ...typography.subheading,
  },
  sectionCard: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.heading,
  },
  suborderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  flex1: {
    flex: 1,
  },
  sellerName: {
    ...typography.subheading,
  },
  muted: {
    ...typography.caption,
  },
  subTotal: {
    ...typography.subheading,
  },
});
