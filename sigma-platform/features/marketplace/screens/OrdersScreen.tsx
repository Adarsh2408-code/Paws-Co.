import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Badge, Button, Card, EmptyState, ErrorBanner, Skeleton } from '../../../components/ui';
import { useOrders } from '../../../services/orderApi';
import { colors, formatPaise, spacing, typography } from '../../../theme/tokens';
import type { OrderSummaryDto } from '../../../types/marketplace';

export interface OrdersScreenProps {
  onBack: () => void;
  onOpenOrder: (orderId: string) => void;
}

export function OrdersScreen({ onBack, onOpenOrder }: OrdersScreenProps) {
  const ordersQuery = useOrders(true);
  const orders = ordersQuery.data ?? [];

  const renderItem = ({ item }: { item: OrderSummaryDto }) => (
    <Card onPress={() => onOpenOrder(item.id)} style={styles.orderCard}>
      <View style={styles.rowBetween}>
        <Text style={styles.orderNumber}>#{item.orderNumber}</Text>
        <Badge
          label={item.status}
          tone={
            item.status === 'Delivered'
              ? 'success'
              : item.status === 'Cancelled'
                ? 'error'
                : 'accent'
          }
        />
      </View>
      <Text style={styles.muted}>
        {item.itemCount} item{item.itemCount > 1 ? 's' : ''} · {formatPaise(item.totalPaise)}
      </Text>
      <Text style={styles.muted}>
        Placed on {new Date(item.createdAt).toLocaleDateString('en-IN')}
      </Text>
    </Card>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Button title="Back" variant="ghost" size="sm" onPress={onBack} />
        <Text style={styles.headerTitle}>My Orders</Text>
        <View style={styles.spacer} />
      </View>

      {ordersQuery.isLoading ? (
        <View style={styles.padded}>
          <Skeleton height={88} />
          <Skeleton height={88} />
        </View>
      ) : ordersQuery.isError ? (
        <View style={styles.padded}>
          <ErrorBanner message="Could not load orders." onRetry={() => ordersQuery.refetch()} />
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.padded}>
          <EmptyState
            title="No orders yet"
            message="When you place an order, it will appear here with live tracking."
          />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={renderItem}
        />
      )}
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
  listContent: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  orderCard: {
    gap: spacing.xs,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderNumber: {
    ...typography.subheading,
  },
  muted: {
    ...typography.caption,
  },
});
