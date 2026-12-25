import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sellerApi } from "../services/sellerApi";
import type { ProductStatus, SellerProductSummary } from "../types/seller.types";
import { formatPaiseToInr, parseInrToPaise, PAWS_THEME } from "../utils/money";

const STATUS_BADGE_COLORS: Record<ProductStatus, string> = {
  Draft: PAWS_THEME.muted,
  PendingReview: PAWS_THEME.warning,
  Active: PAWS_THEME.success,
  Archived: PAWS_THEME.error,
};

export function SellerProductsScreen() {
  const queryClient = useQueryClient();
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [skuInput, setSkuInput] = useState("");
  const [priceInrInput, setPriceInrInput] = useState("");
  const [stockInput, setStockInput] = useState("10");

  const { data: products = [], isLoading, error, refetch } = useQuery({
    queryKey: ["seller", "products"],
    queryFn: () => sellerApi.listProducts(),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ProductStatus }) =>
      sellerApi.updateProductStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["seller", "products"] }),
    onError: () => Alert.alert("Update Failed", "Could not update product status."),
  });

  const quickVariantMutation = useMutation({
    mutationFn: ({
      productId,
      sku,
      pricePaise,
      stockQuantity,
    }: {
      productId: number;
      sku: string;
      pricePaise: number;
      stockQuantity: number;
    }) =>
      sellerApi.addQuickVariant(productId, {
        sku,
        title: "Quick Update",
        pricePaise,
        stockQuantity,
        isActive: true,
      }),
    onSuccess: () => {
      setEditingProductId(null);
      setSkuInput("");
      setPriceInrInput("");
      setStockInput("10");
      queryClient.invalidateQueries({ queryKey: ["seller", "products"] });
      Alert.alert("Saved", "Variant price and stock updated.");
    },
    onError: () => Alert.alert("Save Failed", "Could not save quick price/stock variant."),
  });

  const toggleProductStatus = (product: SellerProductSummary) => {
    const nextStatus: ProductStatus = product.status === "Active" ? "Archived" : "Active";
    statusMutation.mutate({ id: product.id, status: nextStatus });
  };

  const handleSaveQuickUpdate = (productId: number) => {
    const pricePaise = parseInrToPaise(priceInrInput);
    const stock = Number.parseInt(stockInput, 10);
    if (!skuInput.trim() || pricePaise === null || pricePaise <= 0 || Number.isNaN(stock) || stock < 0) {
      Alert.alert("Invalid Values", "Provide a valid SKU, positive Rupee price, and non-negative stock.");
      return;
    }
    quickVariantMutation.mutate({
      productId,
      sku: skuInput.trim(),
      pricePaise,
      stockQuantity: stock,
    });
  };

  const renderProduct = ({ item }: { item: SellerProductSummary }) => {
    const badgeColor = STATUS_BADGE_COLORS[item.status] ?? PAWS_THEME.muted;
    const isEditing = editingProductId === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <View style={[styles.badge, { borderColor: badgeColor }]}>
            <Text style={[styles.badgeText, { color: badgeColor }]}>{item.status.toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.priceText}>{formatPaiseToInr(item.minPricePaise)}</Text>
          <Text style={styles.mutedText}>{item.activeVariantCount} active variant(s)</Text>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => toggleProductStatus(item)}
            disabled={statusMutation.isPending}
          >
            <Text style={styles.primaryBtnText}>
              {item.status === "Active" ? "Set Archived" : "Set Active"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => {
              setEditingProductId(isEditing ? null : item.id);
              setSkuInput(`${item.slug.slice(0, 8).toUpperCase()}-${Date.now().toString().slice(-3)}`);
              setPriceInrInput(item.minPricePaise > 0 ? String(Math.floor(item.minPricePaise / 100)) : "");
            }}
          >
            <Text style={styles.secondaryBtnText}>
              {isEditing ? "Close" : "Quick Stock / Price"}
            </Text>
          </TouchableOpacity>
        </View>

        {isEditing ? (
          <View style={styles.editBox}>
            <Text style={styles.label}>Variant SKU</Text>
            <TextInput
              style={styles.input}
              value={skuInput}
              onChangeText={setSkuInput}
              placeholder="SKU-001"
              placeholderTextColor={PAWS_THEME.muted}
            />
            <View style={styles.splitRow}>
              <View style={styles.half}>
                <Text style={styles.label}>Price (₹)</Text>
                <TextInput
                  style={styles.input}
                  value={priceInrInput}
                  onChangeText={setPriceInrInput}
                  keyboardType="decimal-pad"
                  placeholder="499.00"
                  placeholderTextColor={PAWS_THEME.muted}
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>Stock Qty</Text>
                <TextInput
                  style={styles.input}
                  value={stockInput}
                  onChangeText={setStockInput}
                  keyboardType="number-pad"
                  placeholder="10"
                  placeholderTextColor={PAWS_THEME.muted}
                />
              </View>
            </View>
            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: 12, alignItems: "center" }]}
              onPress={() => handleSaveQuickUpdate(item.id)}
              disabled={quickVariantMutation.isPending}
            >
              <Text style={styles.primaryBtnText}>
                {quickVariantMutation.isPending ? "Saving..." : "Save Variant"}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={PAWS_THEME.ink} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Unable to load your products.</Text>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => refetch()}>
          <Text style={styles.secondaryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <FlatList
      data={products}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderProduct}
      contentContainerStyle={styles.listContent}
      ListEmptyComponent={
        <View style={styles.emptyCard}>
          <Text style={styles.title}>No products yet</Text>
          <Text style={styles.mutedText}>
            Add products and upload media from the Paws-Co. Seller Web Portal.
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  listContent: { padding: 16, paddingBottom: 32, gap: 12 },
  center: { padding: 32, alignItems: "center", gap: 12 },
  errorText: { color: PAWS_THEME.error, fontSize: 13 },
  card: {
    backgroundColor: PAWS_THEME.surface,
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
    padding: 16,
  },
  emptyCard: {
    backgroundColor: PAWS_THEME.surface,
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
    padding: 24,
    alignItems: "center",
    gap: 4,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  title: { color: PAWS_THEME.ink, fontSize: 15, fontWeight: "700", flex: 1 },
  badge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: PAWS_THEME.subtle,
  },
  badgeText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  metaRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  priceText: {
    color: PAWS_THEME.ink,
    fontSize: 15,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  mutedText: { color: PAWS_THEME.muted, fontSize: 12 },
  actionsRow: { flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" },
  primaryBtn: {
    backgroundColor: PAWS_THEME.ink,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  primaryBtnText: { color: PAWS_THEME.surface, fontSize: 12, fontWeight: "700" },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
    backgroundColor: PAWS_THEME.subtle,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  secondaryBtnText: { color: PAWS_THEME.ink, fontSize: 12, fontWeight: "600" },
  editBox: {
    marginTop: 12,
    padding: 12,
    backgroundColor: PAWS_THEME.subtle,
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
  },
  splitRow: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  label: { color: PAWS_THEME.ink, fontSize: 12, fontWeight: "600", marginTop: 8, marginBottom: 4 },
  input: {
    backgroundColor: PAWS_THEME.surface,
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
    color: PAWS_THEME.ink,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
});
