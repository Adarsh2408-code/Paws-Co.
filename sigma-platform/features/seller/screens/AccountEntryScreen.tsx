import { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../../../navigation/AuthContext";
import { getAuthRoles } from "../../../utils/authRoles";
import { SellerDashboardScreen } from "./SellerDashboardScreen";
import { SellerKycScreen } from "./SellerKycScreen";
import { PAWS_THEME } from "../utils/money";

export function AccountSellerEntryScreen() {
  const { user, token, roles } = useAuth();
  const [view, setView] = useState<"account" | "seller-dashboard" | "seller-kyc">("account");

  const combinedRoles = [
    ...roles.map((r) => r.trim().toLowerCase()),
    ...getAuthRoles(user, token),
  ];
  const isSeller = combinedRoles.includes("seller") || combinedRoles.includes("sellerstaff");

  if (view === "seller-dashboard" && isSeller) {
    return <SellerDashboardScreen onBack={() => setView("account")} />;
  }

  if (view === "seller-kyc" && !isSeller) {
    return (
      <View style={styles.container}>
        <View style={styles.kycHeader}>
          <Text style={styles.kycHeaderTitle}>Become a Seller</Text>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => setView("account")}>
            <Text style={styles.secondaryBtnText}>Back</Text>
          </TouchableOpacity>
        </View>
        <SellerKycScreen />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll} style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>PAWS-CO.</Text>
        <Text style={styles.title}>Account</Text>
        <Text style={styles.subtitle}>Manage your profile, orders, and pets.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.eyebrow}>MARKETPLACE</Text>
        {isSeller ? (
          <>
            <Text style={styles.sectionTitle}>Seller Hub</Text>
            <Text style={styles.subtitle}>
              Fulfill sub-orders, track KYC status, and manage quick stock or price updates.
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => setView("seller-dashboard")}
            >
              <Text style={styles.primaryBtnText}>Open Seller Dashboard</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.sectionTitle}>Become a Seller</Text>
            <Text style={styles.subtitle}>
              List your pet-care products on Paws-Co. Submit PAN and pickup address KYC (GSTIN optional).
            </Text>
            <TouchableOpacity
              style={styles.accentBtn}
              onPress={() => setView("seller-kyc")}
            >
              <Text style={styles.primaryBtnText}>Apply for Seller KYC</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PAWS_THEME.canvas },
  scroll: { padding: 20, gap: 16 },
  kycHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: PAWS_THEME.surface,
    borderBottomWidth: 1,
    borderBottomColor: PAWS_THEME.border,
  },
  kycHeaderTitle: { color: PAWS_THEME.ink, fontSize: 18, fontWeight: "700" },
  card: {
    backgroundColor: PAWS_THEME.surface,
    borderColor: PAWS_THEME.border,
    borderWidth: 1,
    padding: 20,
  },
  eyebrow: {
    color: PAWS_THEME.accent,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  title: { color: PAWS_THEME.ink, fontSize: 26, fontWeight: "700", marginBottom: 6 },
  sectionTitle: { color: PAWS_THEME.ink, fontSize: 18, fontWeight: "700", marginBottom: 6 },
  subtitle: { color: PAWS_THEME.muted, fontSize: 14, lineHeight: 20 },
  primaryBtn: {
    marginTop: 14,
    backgroundColor: PAWS_THEME.ink,
    paddingVertical: 12,
    alignItems: "center",
  },
  accentBtn: {
    marginTop: 14,
    backgroundColor: PAWS_THEME.accent,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryBtnText: { color: PAWS_THEME.surface, fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
    backgroundColor: PAWS_THEME.subtle,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  secondaryBtnText: { color: PAWS_THEME.ink, fontSize: 12, fontWeight: "600" },
});
