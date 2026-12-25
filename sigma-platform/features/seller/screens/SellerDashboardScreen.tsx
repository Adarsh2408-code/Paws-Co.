import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SellerKycScreen } from "./SellerKycScreen";
import { SellerOrderInboxScreen } from "./SellerOrderInboxScreen";
import { SellerProductsScreen } from "./SellerProductsScreen";
import { PAWS_THEME } from "../utils/money";

export type SellerTabKey = "orders" | "products" | "kyc";

interface SellerDashboardScreenProps {
  initialTab?: SellerTabKey;
  onBack?: () => void;
}

export function SellerDashboardScreen({
  initialTab = "orders",
  onBack,
}: SellerDashboardScreenProps) {
  const [activeTab, setActiveTab] = useState<SellerTabKey>(initialTab);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrow}>SELLER OPERATIONS</Text>
            <Text style={styles.title}>Seller Dashboard</Text>
          </View>
          {onBack ? (
            <TouchableOpacity style={styles.backBtn} onPress={onBack}>
              <Text style={styles.backBtnText}>Back</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.tabBar}>
          {(
            [
              { key: "orders", label: "Order Inbox" },
              { key: "products", label: "Products" },
              { key: "kyc", label: "KYC Status" },
            ] as Array<{ key: SellerTabKey; label: string }>
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tabItem, active && styles.tabItemActive]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.content}>
        {activeTab === "orders" ? <SellerOrderInboxScreen /> : null}
        {activeTab === "products" ? <SellerProductsScreen /> : null}
        {activeTab === "kyc" ? <SellerKycScreen /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PAWS_THEME.canvas },
  header: {
    backgroundColor: PAWS_THEME.surface,
    borderBottomWidth: 1,
    borderBottomColor: PAWS_THEME.border,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  eyebrow: {
    color: PAWS_THEME.accent,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 2,
  },
  title: { color: PAWS_THEME.ink, fontSize: 20, fontWeight: "700" },
  backBtn: {
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: PAWS_THEME.subtle,
  },
  backBtnText: { color: PAWS_THEME.ink, fontSize: 12, fontWeight: "600" },
  tabBar: { flexDirection: "row", gap: 4 },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabItemActive: { borderBottomColor: PAWS_THEME.ink },
  tabText: { color: PAWS_THEME.muted, fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: PAWS_THEME.ink },
  content: { flex: 1 },
});
