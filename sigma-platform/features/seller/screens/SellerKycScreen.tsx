import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sellerApi } from "../services/sellerApi";
import type { ApplySellerProfileRequest, KycStatus } from "../types/seller.types";
import { PAWS_THEME } from "../utils/money";

const STATUS_COLORS: Record<KycStatus, string> = {
  Draft: PAWS_THEME.muted,
  Submitted: PAWS_THEME.warning,
  UnderReview: PAWS_THEME.warning,
  Approved: PAWS_THEME.success,
  Rejected: PAWS_THEME.error,
  Suspended: PAWS_THEME.error,
};

interface SellerKycScreenProps {
  onApprovedOrSubmitted?: () => void;
}

export function SellerKycScreen({ onApprovedOrSubmitted }: SellerKycScreenProps) {
  const queryClient = useQueryClient();

  const { data: profile, isLoading, error } = useQuery({
    queryKey: ["seller", "profile"],
    queryFn: () => sellerApi.getMyProfile(),
  });

  const [form, setForm] = useState<ApplySellerProfileRequest>({
    storeName: "",
    pan: "",
    gstin: "",
    description: "",
    contactName: "",
    phone: "",
    email: "",
    addressLabel: "Primary Warehouse",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
  });

  const applyMutation = useMutation({
    mutationFn: (payload: ApplySellerProfileRequest) => sellerApi.applyKyc(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["seller", "profile"] });
      Alert.alert("Application Submitted", "Your Seller KYC application is now pending review.");
      onApprovedOrSubmitted?.();
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Could not submit KYC application.";
      Alert.alert("Submission Failed", msg);
    },
  });

  const updateField = (key: keyof ApplySellerProfileRequest, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    if (
      !form.storeName.trim() ||
      !form.pan.trim() ||
      !form.addressLine1.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.pincode.trim()
    ) {
      Alert.alert("Missing Fields", "Store Name, PAN, and pickup address fields are required.");
      return;
    }
    applyMutation.mutate({
      ...form,
      storeName: form.storeName.trim(),
      pan: form.pan.trim().toUpperCase(),
      gstin: form.gstin?.trim() ? form.gstin.trim().toUpperCase() : undefined,
      addressLine1: form.addressLine1.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
    });
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={PAWS_THEME.ink} />
        <Text style={styles.mutedText}>Loading seller KYC status...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.card}>
        <Text style={styles.errorText}>Unable to load seller profile right now.</Text>
      </View>
    );
  }

  if (profile) {
    const badgeColor = STATUS_COLORS[profile.kycStatus] ?? PAWS_THEME.muted;
    const primaryAddress = profile.pickupAddresses[0];

    return (
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.eyebrow}>SELLER KYC</Text>
            <View style={[styles.badge, { borderColor: badgeColor }]}>
              <Text style={[styles.badgeText, { color: badgeColor }]}>
                {profile.kycStatus.toUpperCase()}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{profile.storeName}</Text>
          {profile.description ? <Text style={styles.bodyText}>{profile.description}</Text> : null}

          <View style={styles.divider} />

          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>PAN</Text>
            <Text style={styles.kvValue}>{profile.panMasked || "Submitted"}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>GSTIN</Text>
            <Text style={styles.kvValue}>{profile.gstinMasked || "Not provided (optional)"}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Verified Badge</Text>
            <Text style={styles.kvValue}>{profile.isVerifiedBadge ? "Verified" : "Pending"}</Text>
          </View>

          {primaryAddress ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionLabel}>PICKUP ADDRESS</Text>
              <Text style={styles.bodyText}>
                {primaryAddress.contactName} — {primaryAddress.phone}
              </Text>
              <Text style={styles.mutedText}>
                {primaryAddress.addressLine1}
                {primaryAddress.addressLine2 ? `, ${primaryAddress.addressLine2}` : ""},{" "}
                {primaryAddress.city}, {primaryAddress.state} {primaryAddress.pincode}
              </Text>
            </>
          ) : null}

          {profile.kycRejectionReason ? (
            <View style={styles.noticeBox}>
              <Text style={styles.noticeTitle}>Review Notes</Text>
              <Text style={styles.errorText}>{profile.kycRejectionReason}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Text style={styles.eyebrow}>BECOME A SELLER</Text>
        <Text style={styles.title}>Seller KYC Application</Text>
        <Text style={styles.mutedText}>
          PAN and pickup address are mandatory. GSTIN is optional for eligible sellers.
        </Text>

        <Text style={styles.label}>Store Name *</Text>
        <TextInput
          style={styles.input}
          value={form.storeName}
          onChangeText={(v) => updateField("storeName", v)}
          placeholder="e.g. Happy Tails Pet Store"
          placeholderTextColor={PAWS_THEME.muted}
        />

        <Text style={styles.label}>PAN Number *</Text>
        <TextInput
          style={styles.input}
          value={form.pan}
          onChangeText={(v) => updateField("pan", v.toUpperCase())}
          autoCapitalize="characters"
          maxLength={10}
          placeholder="ABCDE1234F"
          placeholderTextColor={PAWS_THEME.muted}
        />

        <Text style={styles.label}>GSTIN (Optional)</Text>
        <TextInput
          style={styles.input}
          value={form.gstin}
          onChangeText={(v) => updateField("gstin", v.toUpperCase())}
          autoCapitalize="characters"
          maxLength={15}
          placeholder="27ABCDE1234F1Z5"
          placeholderTextColor={PAWS_THEME.muted}
        />

        <Text style={styles.label}>Contact Phone</Text>
        <TextInput
          style={styles.input}
          value={form.phone}
          onChangeText={(v) => updateField("phone", v)}
          keyboardType="phone-pad"
          placeholder="+91 98765 43210"
          placeholderTextColor={PAWS_THEME.muted}
        />

        <Text style={styles.label}>Pickup Address Line 1 *</Text>
        <TextInput
          style={styles.input}
          value={form.addressLine1}
          onChangeText={(v) => updateField("addressLine1", v)}
          placeholder="Warehouse / Street address"
          placeholderTextColor={PAWS_THEME.muted}
        />

        <Text style={styles.label}>City *</Text>
        <TextInput
          style={styles.input}
          value={form.city}
          onChangeText={(v) => updateField("city", v)}
          placeholder="Mumbai"
          placeholderTextColor={PAWS_THEME.muted}
        />

        <Text style={styles.label}>State *</Text>
        <TextInput
          style={styles.input}
          value={form.state}
          onChangeText={(v) => updateField("state", v)}
          placeholder="Maharashtra"
          placeholderTextColor={PAWS_THEME.muted}
        />

        <Text style={styles.label}>Pincode *</Text>
        <TextInput
          style={styles.input}
          value={form.pincode}
          onChangeText={(v) => updateField("pincode", v)}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="400001"
          placeholderTextColor={PAWS_THEME.muted}
        />

        <TouchableOpacity
          style={[styles.primaryButton, applyMutation.isPending && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={applyMutation.isPending}
        >
          {applyMutation.isPending ? (
            <ActivityIndicator color={PAWS_THEME.surface} />
          ) : (
            <Text style={styles.primaryButtonText}>Submit KYC Application</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  center: { padding: 32, alignItems: "center", gap: 8 },
  card: {
    backgroundColor: PAWS_THEME.surface,
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
    padding: 18,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  eyebrow: {
    color: PAWS_THEME.accent,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  title: {
    color: PAWS_THEME.ink,
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 6,
  },
  sectionLabel: {
    color: PAWS_THEME.muted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 6,
  },
  bodyText: { color: PAWS_THEME.ink, fontSize: 14, lineHeight: 20 },
  mutedText: { color: PAWS_THEME.muted, fontSize: 13, lineHeight: 19, marginBottom: 8 },
  errorText: { color: PAWS_THEME.error, fontSize: 13, lineHeight: 18 },
  badge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: PAWS_THEME.subtle,
  },
  badgeText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  divider: { height: 1, backgroundColor: PAWS_THEME.border, marginVertical: 14 },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
  },
  kvLabel: { color: PAWS_THEME.muted, fontSize: 13 },
  kvValue: { color: PAWS_THEME.ink, fontSize: 13, fontWeight: "600" },
  noticeBox: {
    marginTop: 14,
    padding: 12,
    backgroundColor: PAWS_THEME.subtle,
    borderWidth: 1,
    borderColor: PAWS_THEME.error,
  },
  noticeTitle: {
    color: PAWS_THEME.error,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 4,
  },
  label: {
    color: PAWS_THEME.ink,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 4,
  },
  input: {
    backgroundColor: PAWS_THEME.canvas,
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
    color: PAWS_THEME.ink,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  primaryButton: {
    marginTop: 20,
    backgroundColor: PAWS_THEME.ink,
    paddingVertical: 13,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.6 },
  primaryButtonText: {
    color: PAWS_THEME.surface,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});
