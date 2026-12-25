import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Button, Card, ErrorBanner, Skeleton, TextInput } from '../../../components/ui';
import { useCancelOrder, useOrderDetail, useRequestReturn } from '../../../services/orderApi';
import { colors, formatPaise, spacing, typography } from '../../../theme/tokens';
import type { OrderStatus } from '../../../types/marketplace';

const TIMELINE_ORDER: OrderStatus[] = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

export interface OrderDetailScreenProps {
  orderId: string;
  onBack: () => void;
}

export function OrderDetailScreen({ orderId, onBack }: OrderDetailScreenProps) {
  const orderQuery = useOrderDetail(orderId, true);
  const cancelOrder = useCancelOrder(orderId);
  const requestReturn = useRequestReturn(orderId);
  const [returnReason, setReturnReason] = useState('');
  const [showReturnForm, setShowReturnForm] = useState(false);

  const order = orderQuery.data;

  if (orderQuery.isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.padded}>
          <Skeleton height={120} />
          <Skeleton height={180} />
        </View>
      </SafeAreaView>
    );
  }

  if (orderQuery.isError || !order) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.padded}>
          <Button title="Back" variant="ghost" size="sm" onPress={onBack} />
          <ErrorBanner message="Could not load order details." onRetry={() => orderQuery.refetch()} />
        </View>
      </SafeAreaView>
    );
  }

  const currentIdx = TIMELINE_ORDER.indexOf(order.status);
  const canCancel =
    order.canCancel ?? (order.status === 'Pending' || order.status === 'Confirmed' || order.status === 'Packed');
  const canReturn = order.canReturn ?? order.status === 'Delivered';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Button title="Back" variant="ghost" size="sm" onPress={onBack} />
        <Text style={styles.headerTitle}>Order #{order.orderNumber}</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.sectionCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Tracking timeline</Text>
            <Badge label={order.status} tone="accent" />
          </View>
          {TIMELINE_ORDER.map((step, index) => {
            const completed = currentIdx >= index;
            const label =
              step === 'Pending' ? 'Pending Payment / Confirmation' : step;
            return (
              <View key={step} style={styles.timelineRow}>
                <View style={[styles.dot, completed && styles.dotActive]} />
                <Text style={[styles.timelineLabel, completed && styles.timelineActive]}>
                  {label}
                </Text>
              </View>
            );
          })}
          {order.courierName || order.awbNumber ? (
            <View style={styles.trackingMeta}>
              {order.courierName ? (
                <Text style={styles.muted}>Courier: {order.courierName}</Text>
              ) : null}
              {order.awbNumber ? (
                <Text style={styles.muted}>AWB: {order.awbNumber}</Text>
              ) : null}
            </View>
          ) : null}
        </Card>

        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Items</Text>
          {order.items.map((item) => (
            <View key={item.id} style={styles.rowBetween}>
              <Text style={styles.bodyText} numberOfLines={1}>
                {item.quantity}× {item.title}
              </Text>
              <Text style={styles.bodyText}>{formatPaise(item.lineTotalPaise)}</Text>
            </View>
          ))}
          <View style={[styles.rowBetween, styles.totalRow]}>
            <Text style={styles.sectionTitle}>Total</Text>
            <Text style={styles.sectionTitle}>{formatPaise(order.totalPaise)}</Text>
          </View>
        </Card>

        {canCancel ? (
          <Button
            title="Cancel order"
            variant="danger"
            fullWidth
            loading={cancelOrder.isPending}
            onPress={() => cancelOrder.mutate('Cancelled by buyer')}
          />
        ) : null}

        {canReturn ? (
          <Card style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Returns</Text>
              <Button
                title={showReturnForm ? 'Close' : 'Request return'}
                variant="outline"
                size="sm"
                onPress={() => setShowReturnForm((prev) => !prev)}
              />
            </View>
            {showReturnForm ? (
              <View style={styles.returnForm}>
                <TextInput
                  label="Reason for return"
                  placeholder="Damaged item, wrong variant, etc."
                  value={returnReason}
                  onChangeText={setReturnReason}
                />
                <Button
                  title="Submit return request"
                  loading={requestReturn.isPending}
                  disabled={!returnReason.trim()}
                  onPress={() =>
                    requestReturn.mutate(
                      { reason: returnReason.trim() },
                      {
                        onSuccess: () => {
                          setShowReturnForm(false);
                          setReturnReason('');
                        },
                      },
                    )
                  }
                />
              </View>
            ) : null}
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    ...typography.heading,
  },
  spacer: {
    width: 48,
  },
  padded: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  sectionCard: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.heading,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
  },
  dotActive: {
    backgroundColor: colors.success,
  },
  timelineLabel: {
    ...typography.bodyMuted,
  },
  timelineActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  trackingMeta: {
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 2,
  },
  bodyText: {
    ...typography.body,
    flex: 1,
  },
  muted: {
    ...typography.caption,
  },
  totalRow: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  returnForm: {
    gap: spacing.sm,
  },
});
