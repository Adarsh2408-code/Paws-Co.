import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Skeleton,
  TextInput,
} from '../../../components/ui';
import { useAuth } from '../../../navigation/AuthContext';
import {
  useApplyCoupon,
  useCart,
  useRemoveCartItem,
  useRemoveCoupon,
  useUpdateCartItem,
} from '../../../services/cartApi';
import { colors, formatPaise, spacing, typography } from '../../../theme/tokens';
import type { CartDtoExtended, CartItemDto } from '../../../types/marketplace';

export interface CartScreenProps {
  onBrowseCatalog: () => void;
  onProceedToCheckout: () => void;
}

export function CartScreen({ onBrowseCatalog, onProceedToCheckout }: CartScreenProps) {
  const { isAuthenticated } = useAuth();
  const cartQuery = useCart(isAuthenticated);
  const updateItem = useUpdateCartItem(isAuthenticated);
  const removeItem = useRemoveCartItem(isAuthenticated);
  const applyCoupon = useApplyCoupon();
  const removeCoupon = useRemoveCoupon();
  const [couponInput, setCouponInput] = useState('');

  const cart = cartQuery.data as CartDtoExtended | undefined;

  const groupedBySeller = useMemo(() => {
    const groups = new Map<string, CartItemDto[]>();
    for (const item of cart?.items ?? []) {
      const sellerKey = item.sellerName ?? 'Paws-Co. Marketplace';
      const existing = groups.get(sellerKey) ?? [];
      existing.push(item);
      groups.set(sellerKey, existing);
    }
    return Array.from(groups.entries());
  }, [cart?.items]);

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code || !isAuthenticated) return;
    applyCoupon.mutate(code, {
      onSuccess: () => setCouponInput(''),
    });
  };

  if (cartQuery.isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.padded}>
          <Skeleton height={32} width="40%" />
          <Skeleton height={110} />
          <Skeleton height={110} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Cart</Text>
        <Text style={styles.subtitle}>
          {isAuthenticated ? 'Server-verified totals' : 'Guest cart saved on this device'}
        </Text>

        {cartQuery.isError ? (
          <ErrorBanner message="Could not load cart." onRetry={() => cartQuery.refetch()} />
        ) : null}

        {!cart || cart.items.length === 0 ? (
          <EmptyState
            title="Your cart is empty"
            message="Explore food, treats, toys, and daily essentials for your pets."
            actionLabel="Browse catalog"
            onAction={onBrowseCatalog}
          />
        ) : (
          <View style={styles.sections}>
            {groupedBySeller.map(([sellerName, items]) => (
              <Card key={sellerName} style={styles.sellerGroup}>
                <View style={styles.sellerHeader}>
                  <Text style={styles.sellerName}>{sellerName}</Text>
                  <Badge label={`${items.length} item${items.length > 1 ? 's' : ''}`} />
                </View>

                {items.map((item) => {
                  const isLowStock = item.stockStatus === 'LowStock';
                  const isOutOfStock = item.stockStatus === 'OutOfStock';
                  return (
                    <View key={item.id} style={styles.itemBlock}>
                      <View style={styles.itemRow}>
                        <Text style={styles.itemTitle} numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text style={styles.itemPrice}>
                          {formatPaise(item.lineTotalPaise)}
                        </Text>
                      </View>

                      <View style={styles.badgeRow}>
                        <Text style={styles.unitPrice}>
                          {formatPaise(item.unitPricePaise)} each
                        </Text>
                        {isOutOfStock ? (
                          <Badge label="Out of stock" tone="error" />
                        ) : isLowStock ? (
                          <Badge label="Low stock" tone="warning" />
                        ) : null}
                      </View>

                      <View style={styles.controlsRow}>
                        <View style={styles.qtyControls}>
                          <Button
                            title="-"
                            variant="outline"
                            size="sm"
                            onPress={() =>
                              updateItem.mutate({
                                itemId: item.id,
                                quantity: Math.max(0, item.quantity - 1),
                              })
                            }
                          />
                          <Text style={styles.qtyText}>{item.quantity}</Text>
                          <Button
                            title="+"
                            variant="outline"
                            size="sm"
                            onPress={() =>
                              updateItem.mutate({
                                itemId: item.id,
                                quantity: item.quantity + 1,
                              })
                            }
                          />
                        </View>
                        <Button
                          title="Remove"
                          variant="ghost"
                          size="sm"
                          onPress={() => removeItem.mutate(item.id)}
                        />
                      </View>
                    </View>
                  );
                })}
              </Card>
            ))}

            {isAuthenticated ? (
              <Card style={styles.couponCard}>
                <Text style={styles.sectionTitle}>Coupon</Text>
                {cart.couponCode ? (
                  <View style={styles.appliedCouponRow}>
                    <Badge label={`Applied: ${cart.couponCode}`} tone="success" />
                    <Button
                      title="Remove"
                      variant="ghost"
                      size="sm"
                      loading={removeCoupon.isPending}
                      onPress={() => removeCoupon.mutate()}
                    />
                  </View>
                ) : (
                  <View style={styles.couponRow}>
                    <TextInput
                      placeholder="Enter coupon code"
                      autoCapitalize="characters"
                      value={couponInput}
                      onChangeText={setCouponInput}
                      containerStyle={styles.flex1}
                    />
                    <Button
                      title="Apply"
                      variant="secondary"
                      size="sm"
                      loading={applyCoupon.isPending}
                      disabled={!couponInput.trim()}
                      onPress={handleApplyCoupon}
                    />
                  </View>
                )}
                {applyCoupon.isError ? (
                  <ErrorBanner message="Coupon could not be applied." />
                ) : null}
              </Card>
            ) : null}

            <Card style={styles.summaryCard}>
              <Text style={styles.sectionTitle}>Price breakdown</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryValue}>{formatPaise(cart.subtotalPaise)}</Text>
              </View>
              {cart.discountPaise && cart.discountPaise > 0 ? (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Coupon discount</Text>
                  <Text style={styles.discountValue}>-{formatPaise(cart.discountPaise)}</Text>
                </View>
              ) : null}
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Shipping</Text>
                <Text style={styles.summaryValue}>
                  {cart.shippingPaise === 0 ? 'Free' : formatPaise(cart.shippingPaise)}
                </Text>
              </View>
              {cart.gstPaise !== undefined ? (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>GST (included)</Text>
                  <Text style={styles.summaryValue}>{formatPaise(cart.gstPaise)}</Text>
                </View>
              ) : null}
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Grand total</Text>
                <Text style={styles.totalValue}>{formatPaise(cart.totalPaise)}</Text>
              </View>
            </Card>
          </View>
        )}
      </ScrollView>

      {cart && cart.items.length > 0 ? (
        <View style={styles.stickyFooter}>
          <Button
            title={
              isAuthenticated
                ? `Proceed to Checkout · ${formatPaise(cart.totalPaise)}`
                : 'Sign in to Checkout'
            }
            fullWidth
            onPress={onProceedToCheckout}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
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
  title: {
    ...typography.title,
  },
  subtitle: {
    ...typography.bodyMuted,
    marginTop: -spacing.xs,
  },
  sections: {
    gap: spacing.md,
  },
  sellerGroup: {
    gap: spacing.md,
  },
  sellerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sellerName: {
    ...typography.subheading,
  },
  itemBlock: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemRow: {
    flexDirection: 'row',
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
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  unitPrice: {
    ...typography.caption,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  qtyText: {
    ...typography.subheading,
    minWidth: 24,
    textAlign: 'center',
  },
  couponCard: {
    gap: spacing.sm,
  },
  couponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  appliedCouponRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  flex1: {
    flex: 1,
  },
  sectionTitle: {
    ...typography.heading,
  },
  summaryCard: {
    gap: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    ...typography.bodyMuted,
  },
  summaryValue: {
    ...typography.body,
  },
  discountValue: {
    ...typography.body,
    color: colors.success,
    fontWeight: '600',
  },
  totalRow: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: {
    ...typography.heading,
  },
  totalValue: {
    ...typography.heading,
  },
  stickyFooter: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
