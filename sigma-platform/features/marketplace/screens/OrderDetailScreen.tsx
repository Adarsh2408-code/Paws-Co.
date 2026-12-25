import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRoute, type RouteProp } from "@react-navigation/native";
import { Badge, Button, Card, ErrorBanner, Skeleton, TextInput } from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import {
  useCancelOrderMutation,
  useOrderDetailQuery,
  useRequestReturnMutation,
} from "../../../services/orderApi";
import { borders, colors, formatPaise, spacing, typography } from "../../../theme/tokens";
import { getApiErrorMessage, type SubOrderDto } from "../../../types/marketplace";

type DetailRouteProp = RouteProp<RootCommerceStackParamList, "OrderDetail">;

const TIMELINE_STEPS = ["Confirmed", "Packed", "Shipped", "Delivered"] as const;

function getStepIndex(status: string): number {
  if (status === "PendingPayment" || status === "PendingConfirmation") return -1;
  return TIMELINE_STEPS.indexOf(status as (typeof TIMELINE_STEPS)[number]);
}

function canCancelOrder(subOrders: SubOrderDto[]): boolean {
  if (subOrders.length === 0) return false;
  return subOrders.every(
    (so) =>
      so.status === "PendingPayment" ||
      so.status === "PendingConfirmation" ||
      so.status === "Confirmed" ||
      so.status === "Packed"
  );
}

export function OrderDetailScreen() {
  const route = useRoute<DetailRouteProp>();
  const { orderId } = route.params;
  const { isAuthenticated } = useAuth();

  const orderQuery = useOrderDetailQuery(orderId, isAuthenticated);
  const cancelOrder = useCancelOrderMutation();
  const requestReturn = useRequestReturnMutation();

  const [returnSubOrderId, setReturnSubOrderId] = useState<number | null>(null);
  const [returnReason, setReturnReason] = useState("");

  if (orderQuery.isLoading) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Skeleton height={120} />
        <Skeleton height={220} />
      </ScrollView>
    );
  }

  if (orderQuery.isError || !orderQuery.data) {
    return (
      <View style={[styles.screen, styles.content]}>
        <ErrorBanner message="Could not load order details." onRetry={() => void orderQuery.refetch()} />
      </View>
    );
  }

  const order = orderQuery.data;
  const cancellable = canCancelOrder(order.subOrders);

  const handleCancel = () => {
    Alert.alert("Cancel Order", "Are you sure you want to cancel this order?", [
      { text: "Keep Order", style: "cancel" },
      {
        text: "Cancel Order",
        style: "destructive",
        onPress: () =>
          cancelOrder.mutate(order.id, {
            onSuccess: () => Alert.alert("Cancelled", "Your order has been cancelled."),
            onError: (err) => Alert.alert("Cannot Cancel", getApiErrorMessage(err, "Cancellation failed.")),
          }),
      },
    ]);
  };

  const handleSubmitReturn = (subOrderId: number) => {
    if (!returnReason.trim()) {
      Alert.alert("Reason Required", "Please describe the reason for returning this item.");
      return;
    }
    requestReturn.mutate(
      { subOrderId, reason: returnReason.trim() },
      {
        onSuccess: () => {
          setReturnSubOrderId(null);
          setReturnReason("");
          Alert.alert("Return Requested", "Our ops team will review your return request shortly.");
        },
        onError: (err) => Alert.alert("Return Failed", getApiErrorMessage(err, "Could not submit return.")),
      }
    );
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.mono}>{order.orderNumber}</Text>
          <Badge label={String(order.paymentStatus)} tone="accent" />
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.caption}>Subtotal</Text>
          <Text style={styles.priceSm}>{formatPaise(order.subtotalPaise)}</Text>
        </View>
        {order.discountPaise > 0 ? (
          <View style={styles.kvRow}>
            <Text style={styles.caption}>Discount</Text>
            <Text style={styles.discountText}>−{formatPaise(order.discountPaise)}</Text>
          </View>
        ) : null}
        <View style={styles.kvRow}>
          <Text style={styles.caption}>Shipping</Text>
          <Text style={styles.priceSm}>{formatPaise(order.shippingPaise)}</Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.caption}>GST</Text>
          <Text style={styles.priceSm}>{formatPaise(order.taxPaise)}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.kvRow}>
          <Text style={styles.bodyStrong}>Total</Text>
          <Text style={styles.price}>{formatPaise(order.totalPaise)}</Text>
        </View>

        {cancellable ? (
          <Button
            label="Cancel Order"
            variant="danger"
            size="sm"
            loading={cancelOrder.isPending}
            onPress={handleCancel}
          />
        ) : null}
      </Card>

      {order.subOrders.map((sub) => {
        const activeStep = getStepIndex(sub.status);
        const canReturn = sub.status === "Delivered";
        const showingReturnForm = returnSubOrderId === sub.id;

        return (
          <Card key={sub.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.mono}>{sub.subOrderNumber}</Text>
              <Badge label={sub.status} tone="accent" />
            </View>

            {/* Tracking Timeline */}
            <View style={styles.timeline}>
              <View style={styles.timelineStep}>
                <View style={[styles.dot, styles.dotDone]} />
                <Text style={styles.stepLabelDone}>
                  {sub.status === "PendingPayment" ? "Pending Payment" : "Order Placed"}
                </Text>
              </View>
              {TIMELINE_STEPS.map((step, index) => {
                const done = activeStep >= index;
                return (
                  <View key={step} style={styles.timelineStep}>
                    <View style={[styles.dot, done ? styles.dotDone : styles.dotPending]} />
                    <Text style={done ? styles.stepLabelDone : styles.stepLabelPending}>{step}</Text>
                  </View>
                );
              })}
            </View>

            {sub.trackingNumber ? (
              <Card subtle style={styles.awbCard}>
                <Text style={styles.caption}>Courier: {sub.courierName || "Courier Partner"}</Text>
                <Text style={styles.mono}>AWB: {sub.trackingNumber}</Text>
              </Card>
            ) : null}

            {(sub.items ?? []).map((item) => (
              <View key={item.id} style={styles.itemRow}>
                <View style={styles.flex1}>
                  <Text style={styles.bodyStrong}>{item.productTitleSnapshot}</Text>
                  <Text style={styles.caption}>
                    {item.variantLabelSnapshot} × {item.quantity}
                  </Text>
                </View>
                <Text style={styles.priceSm}>{formatPaise(item.lineTotalPaise)}</Text>
              </View>
            ))}

            {canReturn && !showingReturnForm ? (
              <Button
                label="Request Return"
                variant="secondary"
                size="sm"
                onPress={() => {
                  setReturnSubOrderId(sub.id);
                  setReturnReason("");
                }}
              />
            ) : null}

            {showingReturnForm ? (
              <Card subtle style={styles.returnBox}>
                <Text style={styles.label}>Return Reason</Text>
                <TextInput
                  value={returnReason}
                  onChangeText={setReturnReason}
                  placeholder="Damaged packaging / wrong variant..."
                  multiline
                />
                <View style={styles.rowGap}>
                  <Button
                    label="Submit Return"
                    size="sm"
                    loading={requestReturn.isPending}
                    onPress={() => handleSubmitReturn(sub.id)}
                    style={styles.flex1}
                  />
                  <Button
                    label="Cancel"
                    variant="secondary"
                    size="sm"
                    onPress={() => setReturnSubOrderId(null)}
                    style={styles.flex1}
                  />
                </View>
              </Card>
            ) : null}
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  card: { gap: spacing.md },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  rowGap: { flexDirection: "row", gap: spacing.sm },
  flex1: { flex: 1 },
  mono: { fontFamily: "DejaVu Sans Mono", fontSize: 13, fontWeight: "700", color: colors.primaryInk },
  caption: { ...typography.caption },
  label: { ...typography.label },
  bodyStrong: { ...typography.bodyStrong },
  price: { ...typography.price, fontSize: 18 },
  priceSm: { ...typography.price, fontSize: 13 },
  discountText: { ...typography.price, fontSize: 13, color: colors.success },
  kvRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  divider: { height: borders.hairline, backgroundColor: colors.border },
  timeline: { gap: spacing.sm, paddingVertical: spacing.xs },
  timelineStep: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  dot: { width: 10, height: 10, borderWidth: borders.hairline, borderRadius: 5 },
  dotDone: { backgroundColor: colors.success, borderColor: colors.success },
  dotPending: { backgroundColor: colors.subtle, borderColor: colors.border },
  stepLabelDone: { fontSize: 13, fontWeight: "600", color: colors.primaryInk },
  stepLabelPending: { fontSize: 13, color: colors.mutedInk },
  awbCard: { gap: 4 },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.sm,
    borderTopWidth: borders.hairline,
    borderTopColor: colors.border,
  },
  returnBox: { gap: spacing.sm },
});
