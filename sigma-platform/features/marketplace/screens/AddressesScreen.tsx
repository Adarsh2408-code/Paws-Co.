import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, EmptyState, ErrorBanner, Skeleton, TextInput } from '../../../components/ui';
import { addressApi, addressKeys, useAddresses, useCreateAddress } from '../../../services/addressApi';
import { colors, spacing, typography } from '../../../theme/tokens';

export interface AddressesScreenProps {
  onBack: () => void;
}

export function AddressesScreen({ onBack }: AddressesScreenProps) {
  const queryClient = useQueryClient();
  const addressesQuery = useAddresses(true);
  const createAddress = useCreateAddress();

  const deleteAddress = useMutation({
    mutationFn: (id: string) => addressApi.deleteAddress(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: addressKeys.all }),
  });

  const setDefault = useMutation({
    mutationFn: (id: string) => addressApi.updateAddress(id, { isDefault: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: addressKeys.all }),
  });

  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  const addresses = addressesQuery.data ?? [];

  const handleSave = () => {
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
        onSuccess: () => {
          setShowForm(false);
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Button title="Back" variant="ghost" size="sm" onPress={onBack} />
        <Text style={styles.headerTitle}>Addresses</Text>
        <Button
          title={showForm ? 'Close' : 'Add'}
          variant="ghost"
          size="sm"
          onPress={() => setShowForm((prev) => !prev)}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {showForm ? (
          <Card style={styles.formCard}>
            <Text style={styles.sectionTitle}>New address</Text>
            <TextInput label="Label" value={label} onChangeText={setLabel} />
            <TextInput label="Recipient name" value={recipientName} onChangeText={setRecipientName} />
            <TextInput label="Phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
            <TextInput label="Address line 1" value={line1} onChangeText={setLine1} />
            <TextInput label="City" value={city} onChangeText={setCity} />
            <TextInput label="State" value={stateName} onChangeText={setStateName} />
            <TextInput label="Pincode" keyboardType="number-pad" maxLength={6} value={pincode} onChangeText={setPincode} />
            <Button title="Save address" loading={createAddress.isPending} onPress={handleSave} />
          </Card>
        ) : null}

        {addressesQuery.isLoading ? (
          <Skeleton height={100} />
        ) : addressesQuery.isError ? (
          <ErrorBanner message="Could not load addresses." onRetry={() => addressesQuery.refetch()} />
        ) : addresses.length === 0 ? (
          <EmptyState title="No saved addresses" message="Add a delivery address for faster checkout." />
        ) : (
          addresses.map((address) => (
            <Card key={address.id} style={styles.addressCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>{address.label}</Text>
                {address.isDefault ? <Badge label="Default" tone="accent" /> : null}
              </View>
              <Text style={styles.bodyText}>{address.recipientName} · {address.phone}</Text>
              <Text style={styles.muted}>
                {address.line1}, {address.city}, {address.state} - {address.pincode}
              </Text>
              <View style={styles.actionsRow}>
                {!address.isDefault ? (
                  <Button
                    title="Set default"
                    variant="outline"
                    size="sm"
                    onPress={() => setDefault.mutate(address.id)}
                  />
                ) : null}
                <Button
                  title="Delete"
                  variant="ghost"
                  size="sm"
                  onPress={() => deleteAddress.mutate(address.id)}
                />
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { ...typography.heading },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  formCard: { gap: spacing.sm },
  addressCard: { gap: spacing.xs },
  sectionTitle: { ...typography.subheading },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bodyText: { ...typography.body },
  muted: { ...typography.caption },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
});
