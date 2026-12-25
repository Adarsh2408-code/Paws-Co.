import { useEffect, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Badge,
  Button,
  Card,
  Chip,
  ErrorBanner,
  Skeleton,
  TextInput,
} from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { useAddressesQuery, useCreateAddressMutation } from "../../../services/addressApi";
import { useCartQuery } from "../../../services/cartApi";
import { useCheckoutMutation } from "../../../services/orderApi";
import { borders, colors, formatPaise, spacing, typography } from "../../../theme/tokens";
import {
  COD_CAP_PAISE,
  createIdempotencyKey,
  getApiErrorMessage,
  type AddressUpsertRequest,
  type OrderDto,
} from "../../../types/marketplace";

type CheckoutRouteProp = RouteProp<RootCommerceStackParamList, "Checkout">;
type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

export function CheckoutScreen() {
  const route = useRoute<CheckoutRouteProp>();
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated } = useAuth();
  const couponCode = route.params?.couponCode;

  const addressesQuery = useAddressesQuery(isAuthenticated);
  const createAddress = useCreateAddressMutation();
  const cartQuery = useCartQuery(isAuthenticated, couponCode);
  const checkout = useCheckoutMutation();

  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<0 | 1>(0); // 0 = Prepaid, 1 = COD
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddress, setNewAddress] = useState<AddressUpsertRequest>({
    label: "Home",
    recipientName: "",
    phoneNumber: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
    isDefault: true,
  });
  const [mockPaymentOrder, setMockPaymentOrder] = useState<OrderDto | null>(null);

  // Persist a single UUID Idempotency-Key per checkout attempt so double-taps never duplicate orders
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  const addresses = addressesQuery.data ?? [];
  useEffect(() => {
    if (addresses.length > 0 && selectedAddressId === null) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0];
      setSelectedAddressId(def.id);
    }
  }, [addresses, selectedAddressId]);

  const grandTotalPaise = cartQuery.data?.grandTotalPaise ?? 0;
  const codExceeded = grandTotalPaise > COD_CAP_PAISE;

  useEffect(() => {
    if (codExceeded && paymentMethod === 1) {
      setPaymentMethod(0);
    }
  }, [codExceeded, paymentMethod]);

  const handleSaveAddress = () => {
    if (
      !newAddress.recipientName.trim() ||
      !newAddress.phoneNumber.trim() ||
      !newAddress.line1.trim() ||
      !newAddress.city.trim() ||
      !newAddress.state.trim() ||
      newAddress.pincode.trim().length !== 6
    ) {
      Alert.alert("Missing Fields", "Fill recipient, phone, address line, city, state, and 6-digit pincode.");
      return;
    }

    createAddress.mutate(
      {
        ...newAddress,
        label: newAddress.label.trim() || "Home",
        recipientName: newAddress.recipientName.trim(),
        phoneNumber: newAddress.phoneNumber.trim(),
        line1: newAddress.line1.trim(),
        line2: newAddress.line2?.trim() || null,
        city: newAddress.city.trim(),
        state: newAddress.state.trim(),
        pincode: newAddress.pincode.trim(),
      },
      {
        onSuccess: (created) => {
          setSelectedAddressId(created.id);
          setShowAddAddress(false);
        },
        onError: (err) => Alert.alert("Address Error", getApiErrorMessage(err, "Could not save address.")),
      }
    );
  };

  const handlePlaceOrder = () => {
    if (!selectedAddressId) {
      Alert.alert("Select Address", "Please select or add a delivery address.");
      return;
    }
    if (checkout.isPending) return;

    checkout.mutate(
      {
        payload: {
          addressId: selectedAddressId,
          paymentMethod,
          couponCode: couponCode || null,
        },
        idempotencyKey: idempotencyKeyRef.current,
      },
      {
        onSuccess: (order) => {
          idempotencyKeyRef.current = createIdempotencyKey();
          const payment = order.payments?.[0];
          const isMockGateway =
            paymentMethod === 0 &&
            (payment?.gatewayName?.toLowerCase().includes("mock") ?? false);

          if (isMockGateway) {
            setMockPaymentOrder(order);
            return;
          }

          navigation.replace("OrderConfirmation", { order });
        },
        onError: (err) => {
          Alert.alert("Checkout Failed", getApiErrorMessage(err, "Could not complete checkout."));
        },
      }
    );
  };

  if (cartQuery.isLoading || addressesQuery.isLoading) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Skeleton height={120} />
        <Skeleton height={100} />
        <Skeleton height={140} />
      </ScrollView>
    );
  }

  if (cartQuery.isError) {
    return (
      <View style={[styles.screen, styles.content]}>
        <ErrorBanner message="Unable to load cart summary." onRetry={() => void cartQuery.refetch()} />
      </View>
    );
  }

  if (mockPaymentOrder) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Badge label="Dev Mock Gateway" tone="warning" />
          <Text style={styles.title}>Complete Prepaid Payment</Text>
          <Text style={styles.body}>
            Backend returned the development mock payment gateway for order{" "}
            <Text style={styles.mono}>{mockPaymentOrder.orderNumber}</Text>.
          </Text>
          <Text style={styles.price}>{formatPaise(mockPaymentOrder.totalPaise)}</Text>
          <Text style={styles.caption}>
            External Order ID: {mockPaymentOrder.payments?.[0]?.externalOrderId ?? "N/A"}
          </Text>
          <Button
            label="Simulate Payment Success"
            fullWidth
            onPress={() => navigation.replace("OrderConfirmation", { order: mockPaymentOrder })}
          />
          <Button
            label="View Order Pending Payment"
            variant="secondary"
            fullWidth
            onPress={() => navigation.replace("OrderConfirmation", { order: mockPaymentOrder })}
          />
        </Card>
      </ScrollView>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Address Selector */}
        <Card style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Delivery Address</Text>
            <Button
              label={showAddAddress ? "Cancel" : "+ New Address"}
              variant="secondary"
              size="sm"
              onPress={() => setShowAddAddress((prev) => !prev)}
            />
          </View>

          {addresses.map((addr) => {
            const selected = addr.id === selectedAddressId;
            return (
              <Card
                key={addr.id}
                subtle={!selected}
                style={selected ? styles.addressSelected : styles.addressCard}
              >
                <View style={styles.headerRow}>
                  <Text style={styles.bodyStrong}>
                    {addr.label} · {addr.recipientName}
                  </Text>
                  <Chip
                    label={selected ? "Selected" : "Use"}
                    selected={selected}
                    onPress={() => setSelectedAddressId(addr.id)}
                  />
                </View>
                <Text style={styles.caption}>
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ""}, {addr.city}, {addr.state} {addr.pincode}
                </Text>
                <Text style={styles.caption}>{addr.phoneNumber}</Text>
              </Card>
            );
          })}

          {showAddAddress || addresses.length === 0 ? (
            <Card subtle style={styles.addAddressForm}>
              <Text style={styles.label}>Add New Delivery Address</Text>
              <TextInput
                label="Label"
                value={newAddress.label}
                onChangeText={(v) => setNewAddress((p) => ({ ...p, label: v }))}
              />
              <TextInput
                label="Recipient Name *"
                value={newAddress.recipientName}
                onChangeText={(v) => setNewAddress((p) => ({ ...p, recipientName: v }))}
              />
              <TextInput
                label="Phone Number *"
                keyboardType="phone-pad"
                value={newAddress.phoneNumber}
                onChangeText={(v) => setNewAddress((p) => ({ ...p, phoneNumber: v }))}
              />
              <TextInput
                label="Address Line 1 *"
                value={newAddress.line1}
                onChangeText={(v) => setNewAddress((p) => ({ ...p, line1: v }))}
              />
              <TextInput
                label="Address Line 2"
                value={newAddress.line2 ?? ""}
                onChangeText={(v) => setNewAddress((p) => ({ ...p, line2: v }))}
              />
              <View style={styles.rowGap}>
                <TextInput
                  label="City *"
                  containerStyle={styles.flex1}
                  value={newAddress.city}
                  onChangeText={(v) => setNewAddress((p) => ({ ...p, city: v }))}
                />
                <TextInput
                  label="State *"
                  containerStyle={styles.flex1}
                  value={newAddress.state}
                  onChangeText={(v) => setNewAddress((p) => ({ ...p, state: v }))}
                />
              </View>
              <TextInput
                label="Pincode *"
                keyboardType="number-pad"
                maxLength={6}
                value={newAddress.pincode}
                onChangeText={(v) =>
                  setNewAddress((p) => ({ ...p, pincode: v.replace(/\D/g, "").slice(0, 6) }))
                }
              />
              <Button
                label="Save Address"
                onPress={handleSaveAddress}
                loading={createAddress.isPending}
                fullWidth
              />
            </Card>
          ) : null}
        </Card>

        {/* Payment Method */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Payment Method</Text>
          <View style={styles.rowGap}>
            <Chip
              label="Prepaid (UPI / Card)"
              selected={paymentMethod === 0}
              onPress={() => setPaymentMethod(0)}
              style={styles.flex1}
            />
            <Chip
              label="Cash on Delivery"
              selected={paymentMethod === 1}
              onPress={() => {
                if (codExceeded) {
                  Alert.alert("COD Unavailable", `Cash on Delivery is capped at ${formatPaise(COD_CAP_PAISE)}.`);
                  return;
                }
                setPaymentMethod(1);
              }}
              style={codExceeded ? styles.codDisabled : styles.flex1}
            />
          </View>
          {codExceeded ? (
            <Badge
              label={`COD disabled above ${formatPaise(COD_CAP_PAISE)} cap — please pay Prepaid`}
              tone="warning"
            />
          ) : (
            <Text style={styles.caption}>
              Prepaid orders support UPI, Cards, and Netbanking via Razorpay. COD available up to{" "}
              {formatPaise(COD_CAP_PAISE)}.
            </Text>
          )}
        </Card>

        {/* Totals */}
        {cartQuery.data ? (
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Payment Summary</Text>
            <View style={styles.kvRow}>
              <Text style={styles.caption}>Subtotal</Text>
              <Text style={styles.priceSm}>{formatPaise(cartQuery.data.subtotalPaise)}</Text>
            </View>
            {cartQuery.data.discountPaise > 0 ? (
              <View style={styles.kvRow}>
                <Text style={styles.caption}>Discount</Text>
                <Text style={styles.discountText}>−{formatPaise(cartQuery.data.discountPaise)}</Text>
              </View>
            ) : null}
            <View style={styles.kvRow}>
              <Text style={styles.caption}>Shipping</Text>
              <Text style={styles.priceSm}>
                {cartQuery.data.estimatedShippingPaise === 0
                  ? "FREE"
                  : formatPaise(cartQuery.data.estimatedShippingPaise)}
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.caption}>GST</Text>
              <Text style={styles.priceSm}>{formatPaise(cartQuery.data.estimatedTaxPaise)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.kvRow}>
              <Text style={styles.bodyStrong}>Total Payable</Text>
              <Text style={styles.price}>{formatPaise(cartQuery.data.grandTotalPaise)}</Text>
            </View>
          </Card>
        ) : null}
      </ScrollView>

      <View style={styles.stickyBar}>
        <Button
          label={`Place Order · ${formatPaise(grandTotalPaise)}`}
          onPress={handlePlaceOrder}
          loading={checkout.isPending}
          disabled={!selectedAddressId || grandTotalPaise <= 0}
          fullWidth
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 100 },
  card: { gap: spacing.md },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  title: { ...typography.title },
  sectionTitle: { ...typography.heading },
  label: { ...typography.label },
  body: { ...typography.body },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
  mono: { fontFamily: "DejaVu Sans Mono", fontWeight: "700", color: colors.primaryInk },
  addressCard: { gap: spacing.xs, borderColor: colors.border },
  addressSelected: { gap: spacing.xs, borderColor: colors.primaryInk, borderWidth: borders.active },
  addAddressForm: { gap: spacing.sm },
  rowGap: { flexDirection: "row", gap: spacing.sm },
  flex1: { flex: 1 },
  codDisabled: { flex: 1, opacity: 0.45 },
  kvRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  price: { ...typography.price, fontSize: 19 },
  priceSm: { ...typography.price, fontSize: 14 },
  discountText: { ...typography.price, fontSize: 14, color: colors.success },
  divider: { height: borders.hairline, backgroundColor: colors.border },
  stickyBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: borders.hairline,
    borderTopColor: colors.border,
  },
});
