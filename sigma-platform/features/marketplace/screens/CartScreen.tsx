import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { Badge, Button, Card, EmptyState, ErrorBanner, Skeleton, TextInput } from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { setPendingCheckoutRedirect } from "../../../navigation/pendingRedirect";
import {
  useCartItemCount,
  useCartQuery,
  useGuestCartQuery,
  useRemoveCartItemMutation,
  useUpdateCartItemMutation,
} from "../../../services/cartApi";
import { borders, colors, formatPaise, spacing, typography } from "../../../theme/tokens";
import { getApiErrorMessage } from "../../../types/marketplace";

type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

export function CartScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated } = useAuth();

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");

  const count = useCartItemCount(isAuthenticated);
  const serverCart = useCartQuery(isAuthenticated, appliedCoupon || undefined);
  const guestCart = useGuestCartQuery();
  const updateItem = useUpdateCartItemMutation(isAuthenticated);
  const removeItem = useRemoveCartItemMutation(isAuthenticated);

  const handleUpdateQty = (variantId: number, quantity: number) => {
    updateItem.mutate(
      { variantId, quantity },
      {
        onError: (err) => Alert.alert("Cart Update Failed", getApiErrorMessage(err, "Could not update quantity.")),
      }
    );
  };

  const handleRemove = (variantId: number) => {
    removeItem.mutate(variantId, {
      onError: (err) => Alert.alert("Cart Update Failed", getApiErrorMessage(err, "Could not remove item.")),
    });
  };

  const handleProceedToCheckout = () => {
    if (!isAuthenticated) {
      setPendingCheckoutRedirect({ couponCode: appliedCoupon || undefined });
      navigation.navigate("Auth", {
        returnTo: "Checkout",
        couponCode: appliedCoupon || undefined,
      });
      return;
    }
    navigation.navigate("Checkout", { couponCode: appliedCoupon || undefined });
  };

  const isLoading = isAuthenticated ? serverCart.isLoading : guestCart.isLoading;
  const guestItems = guestCart.data ?? [];
  const guestSubtotalPaise = guestItems.reduce(
    (sum, item) => sum + (item.unitPricePaise ?? 0) * item.quantity,
    0
  );

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrow}>{t("cart.eyebrow")}</Text>
            <Text style={styles.title}>{t("cart.title")}</Text>
          </View>
          <Badge label={`${count} item${count === 1 ? "" : "s"}`} tone={count > 0 ? "accent" : "neutral"} />
        </View>

        {isLoading ? (
          <View style={styles.gapMd}>
            <Skeleton height={140} />
            <Skeleton height={120} />
          </View>
        ) : isAuthenticated && serverCart.isError ? (
          <ErrorBanner
            message={t("errors.loadCart")}
            onRetry={() => void serverCart.refetch()}
          />
        ) : count === 0 ? (
          <EmptyState
            title={t("cart.emptyTitle")}
            description={t("cart.emptyDesc")}
            actionLabel={t("cart.browseCatalog")}
            onAction={() => navigation.navigate("SearchResults", {})}
          />
        ) : isAuthenticated && serverCart.data ? (
          <>
            {serverCart.data.groups.map((group) => (
              <Card key={group.sellerProfileId} style={styles.card}>
                <View style={styles.sellerHeader}>
                  <Text style={styles.eyebrow}>Sold By</Text>
                  <Text style={styles.sectionTitle}>{group.storeName}</Text>
                </View>

                {group.items.map((item) => (
                  <View key={item.variantId} style={styles.lineItem}>
                    <View style={styles.lineTop}>
                      <View style={styles.lineInfo}>
                        <Text style={styles.bodyStrong}>{item.productTitle}</Text>
                        <Text style={styles.caption}>
                          {item.variantLabel} · SKU {item.sku}
                        </Text>
                        {item.stockFlag === "OutOfStock" ? (
                          <Badge label="Out of Stock" tone="error" />
                        ) : item.stockFlag === "LowStock" ? (
                          <Badge label={`Low Stock · ${item.stockQuantity} left`} tone="warning" />
                        ) : null}
                      </View>
                      <Text style={styles.price}>{formatPaise(item.lineSubtotalPaise)}</Text>
                    </View>

                    <View style={styles.stepperRow}>
                      <View style={styles.stepper}>
                        <Button
                          label="−"
                          size="sm"
                          variant="secondary"
                          onPress={() => handleUpdateQty(item.variantId, item.quantity - 1)}
                          accessibilityLabel="Decrease quantity"
                        />
                        <Text style={styles.qtyText}>{item.quantity}</Text>
                        <Button
                          label="+"
                          size="sm"
                          variant="secondary"
                          disabled={item.quantity >= item.stockQuantity}
                          onPress={() => handleUpdateQty(item.variantId, item.quantity + 1)}
                          accessibilityLabel="Increase quantity"
                        />
                      </View>
                      <Button
                        label="Remove"
                        size="sm"
                        variant="ghost"
                        onPress={() => handleRemove(item.variantId)}
                      />
                    </View>
                  </View>
                ))}
              </Card>
            ))}

            {/* Coupon Input */}
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Apply Coupon</Text>
              <View style={styles.couponRow}>
                <TextInput
                  containerStyle={styles.couponInput}
                  value={couponInput}
                  onChangeText={(t) => setCouponInput(t.toUpperCase())}
                  autoCapitalize="characters"
                  placeholder="Enter code (e.g. PAWS10)"
                />
                <Button
                  label="Apply"
                  variant="secondary"
                  onPress={() => setAppliedCoupon(couponInput.trim().toUpperCase())}
                />
              </View>
              {appliedCoupon ? (
                <View style={styles.couponAppliedRow}>
                  <Badge
                    label={
                      serverCart.data.discountPaise > 0
                        ? `${appliedCoupon} applied (−${formatPaise(serverCart.data.discountPaise)})`
                        : `${appliedCoupon} checked`
                    }
                    tone={serverCart.data.discountPaise > 0 ? "success" : "warning"}
                  />
                  <Button
                    label="Clear"
                    variant="ghost"
                    size="sm"
                    onPress={() => {
                      setAppliedCoupon("");
                      setCouponInput("");
                    }}
                  />
                </View>
              ) : null}
            </Card>

            {/* Server-Calculated Breakdown */}
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Order Breakdown</Text>
              <View style={styles.kvRow}>
                <Text style={styles.caption}>Subtotal</Text>
                <Text style={styles.priceSm}>{formatPaise(serverCart.data.subtotalPaise)}</Text>
              </View>
              {serverCart.data.discountPaise > 0 ? (
                <View style={styles.kvRow}>
                  <Text style={styles.caption}>Discount</Text>
                  <Text style={styles.discountText}>−{formatPaise(serverCart.data.discountPaise)}</Text>
                </View>
              ) : null}
              <View style={styles.kvRow}>
                <Text style={styles.caption}>Shipping</Text>
                <Text style={styles.priceSm}>
                  {serverCart.data.estimatedShippingPaise === 0
                    ? "FREE"
                    : formatPaise(serverCart.data.estimatedShippingPaise)}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={styles.caption}>GST</Text>
                <Text style={styles.priceSm}>{formatPaise(serverCart.data.estimatedTaxPaise)}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.kvRow}>
                <Text style={styles.bodyStrong}>Grand Total</Text>
                <Text style={styles.total}>{formatPaise(serverCart.data.grandTotalPaise)}</Text>
              </View>
            </Card>
          </>
        ) : (
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Saved Guest Cart</Text>
            <Text style={styles.caption}>
              Sign in to sync your cart, apply coupons, and calculate GST & shipping.
            </Text>
            {guestItems.map((item) => (
              <View key={item.variantId} style={styles.lineItem}>
                <View style={styles.lineTop}>
                  <View style={styles.lineInfo}>
                    <Text style={styles.bodyStrong}>
                      {item.productTitle ?? `Variant #${item.variantId}`}
                    </Text>
                    {item.variantLabel ? <Text style={styles.caption}>{item.variantLabel}</Text> : null}
                  </View>
                  {item.unitPricePaise !== undefined ? (
                    <Text style={styles.price}>{formatPaise(item.unitPricePaise * item.quantity)}</Text>
                  ) : null}
                </View>
                <View style={styles.stepperRow}>
                  <View style={styles.stepper}>
                    <Button
                      label="−"
                      size="sm"
                      variant="secondary"
                      onPress={() => handleUpdateQty(item.variantId, item.quantity - 1)}
                    />
                    <Text style={styles.qtyText}>{item.quantity}</Text>
                    <Button
                      label="+"
                      size="sm"
                      variant="secondary"
                      onPress={() => handleUpdateQty(item.variantId, item.quantity + 1)}
                    />
                  </View>
                  <Button
                    label="Remove"
                    size="sm"
                    variant="ghost"
                    onPress={() => handleRemove(item.variantId)}
                  />
                </View>
              </View>
            ))}
            <View style={styles.divider} />
            <View style={styles.kvRow}>
              <Text style={styles.bodyStrong}>Estimated Subtotal</Text>
              <Text style={styles.total}>{formatPaise(guestSubtotalPaise)}</Text>
            </View>
          </Card>
        )}
      </ScrollView>

      {count > 0 ? (
        <View style={styles.stickyBar}>
          <View>
            <Text style={styles.caption}>
              {isAuthenticated ? "Grand Total" : "Est. Subtotal"}
            </Text>
            <Text style={styles.total}>
              {formatPaise(
                isAuthenticated && serverCart.data
                  ? serverCart.data.grandTotalPaise
                  : guestSubtotalPaise
              )}
            </Text>
          </View>
          <Button
            label={isAuthenticated ? "Proceed to Checkout" : "Sign In to Checkout"}
            onPress={handleProceedToCheckout}
            style={styles.checkoutBtn}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 112,
  },
  gapMd: {
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  eyebrow: {
    ...typography.eyebrow,
  },
  title: {
    ...typography.display,
  },
  sectionTitle: {
    ...typography.heading,
  },
  bodyStrong: {
    ...typography.bodyStrong,
  },
  caption: {
    ...typography.caption,
  },
  card: {
    gap: spacing.md,
  },
  sellerHeader: {
    borderBottomWidth: borders.hairline,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
    gap: 2,
  },
  lineItem: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: borders.hairline,
    borderBottomColor: colors.border,
  },
  lineTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  lineInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  stepperRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  qtyText: {
    ...typography.bodyStrong,
    minWidth: 24,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  couponRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
  },
  couponInput: {
    flex: 1,
  },
  couponAppliedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  price: {
    ...typography.price,
  },
  priceSm: {
    ...typography.price,
    fontSize: 14,
  },
  discountText: {
    ...typography.price,
    fontSize: 14,
    color: colors.success,
  },
  divider: {
    height: borders.hairline,
    backgroundColor: colors.border,
  },
  total: {
    ...typography.price,
    fontSize: 18,
  },
  stickyBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: borders.hairline,
    borderTopColor: colors.border,
  },
  checkoutBtn: {
    flex: 1,
  },
});
