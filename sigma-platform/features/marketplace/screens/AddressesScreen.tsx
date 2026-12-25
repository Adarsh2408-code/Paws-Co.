import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { Badge, Button, Card, EmptyState, ErrorBanner, Skeleton, TextInput } from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import {
  useAddressesQuery,
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useUpdateAddressMutation,
} from "../../../services/addressApi";
import { colors, spacing, typography } from "../../../theme/tokens";
import {
  getApiErrorMessage,
  type AddressUpsertRequest,
  type UserAddressDto,
} from "../../../types/marketplace";

const EMPTY_ADDRESS: AddressUpsertRequest = {
  label: "Home",
  recipientName: "",
  phoneNumber: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
  isDefault: false,
};

export function AddressesScreen() {
  const { isAuthenticated } = useAuth();
  const addressesQuery = useAddressesQuery(isAuthenticated);
  const createAddress = useCreateAddressMutation();
  const updateAddress = useUpdateAddressMutation();
  const deleteAddress = useDeleteAddressMutation();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<AddressUpsertRequest>(EMPTY_ADDRESS);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_ADDRESS, isDefault: (addressesQuery.data?.length ?? 0) === 0 });
    setFormOpen(true);
  };

  const openEdit = (addr: UserAddressDto) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label,
      recipientName: addr.recipientName,
      phoneNumber: addr.phoneNumber,
      line1: addr.line1,
      line2: addr.line2 ?? "",
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      isDefault: addr.isDefault,
    });
    setFormOpen(true);
  };

  const handleSave = () => {
    if (
      !form.recipientName.trim() ||
      !form.phoneNumber.trim() ||
      !form.line1.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      form.pincode.trim().length !== 6
    ) {
      Alert.alert("Missing Fields", "Fill recipient, phone, address, city, state, and 6-digit pincode.");
      return;
    }
    const payload: AddressUpsertRequest = {
      ...form,
      label: form.label.trim() || "Home",
      recipientName: form.recipientName.trim(),
      phoneNumber: form.phoneNumber.trim(),
      line1: form.line1.trim(),
      line2: form.line2?.trim() || null,
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
    };

    const onSuccess = () => {
      setFormOpen(false);
      setEditingId(null);
    };
    const onError = (err: unknown) =>
      Alert.alert("Save Failed", getApiErrorMessage(err, "Could not save address."));

    if (editingId !== null) {
      updateAddress.mutate({ id: editingId, payload }, { onSuccess, onError });
    } else {
      createAddress.mutate(payload, { onSuccess, onError });
    }
  };

  const handleSetDefault = (addr: UserAddressDto) => {
    updateAddress.mutate(
      {
        id: addr.id,
        payload: {
          label: addr.label,
          recipientName: addr.recipientName,
          phoneNumber: addr.phoneNumber,
          line1: addr.line1,
          line2: addr.line2 ?? null,
          city: addr.city,
          state: addr.state,
          pincode: addr.pincode,
          isDefault: true,
        },
      },
      { onError: (err) => Alert.alert("Update Failed", getApiErrorMessage(err, "Could not set default.")) }
    );
  };

  const handleDelete = (id: number) => {
    deleteAddress.mutate(id, {
      onError: (err) => Alert.alert("Delete Failed", getApiErrorMessage(err, "Could not delete address.")),
    });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Saved Addresses</Text>
        <Button label={formOpen ? "Close" : "+ Add"} size="sm" onPress={formOpen ? () => setFormOpen(false) : openCreate} />
      </View>

      {formOpen ? (
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>{editingId ? "Edit Address" : "New Address"}</Text>
          <TextInput label="Label" value={form.label} onChangeText={(v) => setForm((p) => ({ ...p, label: v }))} />
          <TextInput label="Recipient Name *" value={form.recipientName} onChangeText={(v) => setForm((p) => ({ ...p, recipientName: v }))} />
          <TextInput label="Phone *" keyboardType="phone-pad" value={form.phoneNumber} onChangeText={(v) => setForm((p) => ({ ...p, phoneNumber: v }))} />
          <TextInput label="Address Line 1 *" value={form.line1} onChangeText={(v) => setForm((p) => ({ ...p, line1: v }))} />
          <TextInput label="Address Line 2" value={form.line2 ?? ""} onChangeText={(v) => setForm((p) => ({ ...p, line2: v }))} />
          <View style={styles.rowGap}>
            <TextInput label="City *" containerStyle={styles.flex1} value={form.city} onChangeText={(v) => setForm((p) => ({ ...p, city: v }))} />
            <TextInput label="State *" containerStyle={styles.flex1} value={form.state} onChangeText={(v) => setForm((p) => ({ ...p, state: v }))} />
          </View>
          <TextInput
            label="Pincode *"
            keyboardType="number-pad"
            maxLength={6}
            value={form.pincode}
            onChangeText={(v) => setForm((p) => ({ ...p, pincode: v.replace(/\D/g, "").slice(0, 6) }))}
          />
          <Button
            label="Save Address"
            loading={createAddress.isPending || updateAddress.isPending}
            onPress={handleSave}
            fullWidth
          />
        </Card>
      ) : null}

      {addressesQuery.isLoading ? (
        <Skeleton height={120} />
      ) : addressesQuery.isError ? (
        <ErrorBanner message="Could not load addresses." onRetry={() => void addressesQuery.refetch()} />
      ) : (addressesQuery.data?.length ?? 0) === 0 ? (
        <EmptyState title="No saved addresses" description="Add a delivery address for faster checkout." />
      ) : (
        addressesQuery.data!.map((addr) => (
          <Card key={addr.id} style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.bodyStrong}>{addr.label} · {addr.recipientName}</Text>
              {addr.isDefault ? <Badge label="Default" tone="success" /> : null}
            </View>
            <Text style={styles.caption}>
              {addr.line1}
              {addr.line2 ? `, ${addr.line2}` : ""}, {addr.city}, {addr.state} {addr.pincode}
            </Text>
            <Text style={styles.caption}>{addr.phoneNumber}</Text>
            <View style={styles.rowWrap}>
              {!addr.isDefault ? (
                <Button label="Set Default" size="sm" variant="secondary" onPress={() => handleSetDefault(addr)} />
              ) : null}
              <Button label="Edit" size="sm" variant="secondary" onPress={() => openEdit(addr)} />
              <Button label="Delete" size="sm" variant="danger" onPress={() => handleDelete(addr.id)} />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  card: { gap: spacing.sm },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  rowGap: { flexDirection: "row", gap: spacing.sm },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.xs },
  flex1: { flex: 1 },
  title: { ...typography.title },
  sectionTitle: { ...typography.heading },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
});
