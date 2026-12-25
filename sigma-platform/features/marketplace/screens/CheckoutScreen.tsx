import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
  Button,
  Card,
  Chip,
  ErrorBanner,
  Skeleton,
  TextInput,
} from '../../../components/ui';
import { useAuth } from '../../../navigation/AuthContext';
import { useAddresses, useCreateAddress } from '../../../services/addressApi';
import { useCart } from '../../../services/cartApi';
import { useCreateOrder, useVerifyPayment } from '../../../services/orderApi';
import { colors, formatPaise, spacing, typography } from '../../../theme/tokens';
import {
  COD_MAX_CAP_PAISE,
  type CartDtoExtended,
  type CreateOrderResponseDto,
  type PaymentMethod,
} from '../../../types/marketplace';

const IDEMPOTENCY_STORAGE_KEY = '@paws_co/checkout_idempotency_key';

function generateUuidV4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const val = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

export interface CheckoutScreenProps {
  onBack: () => void;
  onOrderConfirmed: (order: CreateOrderResponseDto) => void;
}

const PREPAID_METHODS: Array<{ id: PaymentMethod; label: string }> = [
  { id: 'UPI', label: 'UPI' },
  { id: 'CARD', label: 'Card' },
  { id: 'NETBANKING', label: 'Netbanking' },
];

export function CheckoutScreen({ onBack, onOrderConfirmed }: CheckoutScreenProps) {
  const { isAuthenticated } = useAuth();
  const cartQuery = useCart(isAuthenticated);
  const addressesQuery = useAddresses(isAuthenticated);
  const createAddress = useCreateAddress();
  const createOrder = useCreateOrder();
  const verifyPayment = useVerifyPayment();

  const cart = cartQuery.data as CartDtoExtended | undefined;
  const addresses = addressesQuery.data ?? [];

  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [label, setLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  const totalPaise = cart?.totalPaise ?? 0;
  const isCodEligible = totalPaise > 0 && totalPaise <= COD_MAX_CAP_PAISE;

  useEffect(() => {
    const loadOrCreateKey = async () => {
      const existing = await AsyncStorage.getItem(IDEMPOTENCY_STORAGE_KEY);
      if (existing) {
        setIdempotencyKey(existing);
      } else {
        const next = generateUuidV4();
        await AsyncStorage.setItem(IDEMPOTENCY_STORAGE_KEY, next);
        setIdempotencyKey(next);
      }
    };
    void loadOrCreateKey();
  }, []);

  useEffect(() => {
    if (!selectedAddressId && addresses.length > 0) {
      const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];
      setSelectedAddressId(defaultAddr.id);
    }
  }, [addresses, selectedAddressId]);

  useEffect(() => {
    if (!isCodEligible && paymentMethod === 'COD') {
      setPaymentMethod('UPI');
    }
  }, [isCodEligible, paymentMethod]);

  const handleSaveAddress = () => {
    if (!recipientName.trim() || !phone.trim() || !line1.trim() || !city.trim() || !pincode.trim()) {
      return;
    }
    createAddress.mutate(
      {
        label: label.trim() || 'Home',
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        line1: line1.trim(),
        city: city.trim(),
        state: stateName.trim() || 'India',
        pincode: pincode.trim(),
        isDefault: addresses.length === 0,
      },
      {
        onSuccess: (created) => {
          setSelectedAddressId(created.id);
          setShowAddAddress(false);
          setRecipientName('');
          setPhone('');
          setLine1('');
          setCity('');
          setStateName('');
          setPincode('');
        },
      },
    );
  };

  const handlePlaceOrder = () => {
    if (!selectedAddressId || !idempotencyKey) return;
    setErrorMessage(null);

    createOrder.mutate(
      {
        payload: {
          addressId: selectedAddressId,
          paymentMethod,
          couponCode: cart?.couponCode ?? null,
        },
        idempotencyKey,
      },
      {
        onSuccess: async (order) => {
          if (paymentMethod !== 'COD' && order.mockPaymentSupported) {
            await verifyPayment.mutateAsync({
              orderId: order.orderId,
              razorpayOrderId: order.razorpayOrderId ?? undefined,
              mockSuccess: true,
            });
          }
          await AsyncStorage.removeItem(IDEMPOTENCY_STORAGE_KEY);
          onOrderConfirmed(order);
        },
        onError: () => {
          setErrorMessage('Could not place order. Your idempotency key is preserved for safe retry.');
        },
      },
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Button title="Back" variant="ghost" size="sm" onPress={onBack} />
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {errorMessage ? <ErrorBanner message={errorMessage} /> : null}

        <Card style={styles.sectionCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Delivery address</Text>
            <Button
              title={showAddAddress ? 'Cancel' : 'Add new'}
              variant="ghost"
              size="sm"
              onPress={() => setShowAddAddress((prev) => !prev)}
            />
          </View>

          {addressesQuery.isLoading ? (
            <Skeleton height={72} />
          ) : (
            addresses.map((address) => (
              <Card
                key={address.id}
                onPress={() => setSelectedAddressId(address.id)}
                style={[
                  styles.addressOption,
                  selectedAddressId === address.id && styles.addressSelected,
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.addressLabel}>{address.label}</Text>
                  {address.isDefault ? <Badge label="Default" tone="accent" /> : null}
                </View>
                <Text style={styles.bodyText}>{address.recipientName} · {address.phone}</Text>
                <Text style={styles.mutedText}>
                  {address.line1}, {address.city}, {address.state} - {address.pincode}
                </Text>
              </Card>
            ))
          )}

          {showAddAddress ? (
            <View style={styles.addForm}>
              <TextInput label="Label" value={label} onChangeText={setLabel} />
              <TextInput label="Recipient name" value={recipientName} onChangeText={setRecipientName} />
              <TextInput label="Phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
              <TextInput label="Address line 1" value={line1} onChangeText={setLine1} />
              <TextInput label="City" value={city} onChangeText={setCity} />
              <TextInput label="State" value={stateName} onChangeText={setStateName} />
              <TextInput label="Pincode" keyboardType="number-pad" maxLength={6} value={pincode} onChangeText={setPincode} />
              <Button
                title="Save address"
                loading={createAddress.isPending}
                onPress={handleSaveAddress}
              />
            </View>
          ) : null}
        </Card>

        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Payment method</Text>
          <View style={styles.chipRow}>
            {PREPAID_METHODS.map((method) => (
              <Chip
                key={method.id}
                label={method.label}
                selected={paymentMethod === method.id}
                onPress={() => setPaymentMethod(method.id)}
              />
            ))}
            <Chip
              label="Cash on Delivery"
              selected={paymentMethod === 'COD'}
              onPress={() => {
                if (isCodEligible) setPaymentMethod('COD');
              }}
            />
          </View>
          {!isCodEligible ? (
            <Text style={styles.codNote}>
              Cash on Delivery is available only for orders up to {formatPaise(COD_MAX_CAP_PAISE)}.
              Please choose UPI, Card, or Netbanking.
            </Text>
          ) : (
            <Text style={styles.mutedText}>
              Orders up to {formatPaise(COD_MAX_CAP_PAISE)} are eligible for Cash on Delivery.
            </Text>
          )}
        </Card>

        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Order total</Text>
          <View style={styles.rowBetween}>
            <Text style={styles.bodyText}>Amount payable</Text>
            <Text style={styles.totalAmount}>{formatPaise(totalPaise)}</Text>
          </View>
          <Text style={styles.mutedText}>
            Payments are processed via Razorpay or backend-configured dev mock flow.
          </Text>
        </Card>
      </ScrollView>

      <View style={styles.stickyFooter}>
        <Button
          title={`Place order · ${formatPaise(totalPaise)}`}
          fullWidth
          disabled={!selectedAddressId || totalPaise <= 0}
          loading={createOrder.isPending || verifyPayment.isPending}
          onPress={handlePlaceOrder}
        />
      </View>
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
  },
  addressOption: {
    gap: 2,
  },
  addressSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.subtle,
  },
  addressLabel: {
    ...typography.subheading,
  },
  bodyText: {
    ...typography.body,
  },
  mutedText: {
    ...typography.caption,
  },
  addForm: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  codNote: {
    ...typography.caption,
    color: colors.warning,
  },
  totalAmount: {
    ...typography.heading,
  },
  stickyFooter: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
