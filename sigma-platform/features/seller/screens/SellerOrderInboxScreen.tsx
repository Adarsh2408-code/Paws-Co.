import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sellerApi } from "../services/sellerApi";
import type { SellerSubOrder, SubOrderStatus } from "../types/seller.types";
import { formatPaiseToInr, PAWS_THEME } from "../utils/money";

const FILTERS: Array<SubOrderStatus | "ALL"> = [
  "ALL",
  "PendingConfirmation",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "ReturnRequested",
];

const FILTER_LABELS: Record<string, string> = {
  ALL: "All",
  PendingConfirmation: "Pending",
  Confirmed: "Confirmed",
  Packed: "Packed",
  Shipped: "Shipped",
  Delivered: "Delivered",
  ReturnRequested: "Returns",
};

export function SellerOrderInboxScreen() {
  const queryClient = useQueryClient();
  const [selectedFilter, setSelectedFilter] = useState<SubOrderStatus | "ALL">("ALL");
  const [shippingOrderId, setShippingOrderId] = useState<number | null>(null);
  const [awbInput, setAwbInput] = useState("");
  const [courierInput, setCourierInput] = useState("Delhivery");

  const { data: orders = [], isLoading, error, refetch } = useQuery({
    queryKey: ["seller", "suborders", selectedFilter],
    queryFn: () => sellerApi.listSubOrders(selectedFilter),
  });

  const invalidateOrders = () =>
    queryClient.invalidateQueries({ queryKey: ["seller", "suborders"] });

  const confirmMutation = useMutation({
    mutationFn: (id: number) => sellerApi.confirmSubOrder(id),
    onSuccess: invalidateOrders,
    onError: () => Alert.alert("Action Failed", "Could not confirm this sub-order."),
  });

  const packMutation = useMutation({
    mutationFn: (id: number) => sellerApi.packSubOrder(id),
    onSuccess: invalidateOrders,
    onError: () => Alert.alert("Action Failed", "Could not mark this sub-order as packed."),
  });

  const shipMutation = useMutation({
    mutationFn: ({ id, awb, courierName }: { id: number; awb?: string; courierName?: string }) =>
      sellerApi.shipSubOrder(id, { awb, courierName }),
    onSuccess: () => {
      setShippingOrderId(null);
      setAwbInput("");
      invalidateOrders();
    },
    onError: () => Alert.alert("Shipping Failed", "Could not ship this sub-order."),
  });

  const renderOrder = ({ item }: { item: SellerSubOrder }) => {
    const canConfirm = item.status === "PendingConfirmation";
    const canPack = item.status === "Confirmed";
    const canShip = item.status === "Packed";
    const isShippingThis = shippingOrderId === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.orderTitle}>SubOrder #{item.id}</Text>
          <View style={styles.statusBadge}>
            <Text style={styles.statusText}>{item.status}</Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.metaText}>Order #{item.orderId}</Text>
          <Text style={styles.priceText}>{formatPaiseToInr(item.subtotalPaise)}</Text>
        </View>

        {item.awb ? (
          <Text style={styles.awbText}>
            AWB: {item.awb} {item.courierName ? `(${item.courierName})` : ""}
          </Text>
        ) : null}

        <View style={styles.actionsRow}>
          {canConfirm ? (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => confirmMutation.mutate(item.id)}
              disabled={confirmMutation.isPending}
            >
              <Text style={styles.actionBtnText}>Confirm</Text>
            </TouchableOpacity>
          ) : null}

          {canPack ? (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => packMutation.mutate(item.id)}
              disabled={packMutation.isPending}
            >
              <Text style={styles.actionBtnText}>Mark Packed</Text>
            </TouchableOpacity>
          ) : null}

          {canShip && !isShippingThis ? (
            <TouchableOpacity
              style={[styles.actionBtn, styles.accentBtn]}
              onPress={() => {
                setShippingOrderId(item.id);
                setAwbInput("");
              }}
            >
              <Text style={styles.actionBtnText}>Ship</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {isShippingThis ? (
          <View style={styles.shipBox}>
            <Text style={styles.shipLabel}>AWB Number (leave blank to auto-generate)</Text>
            <TextInput
              style={styles.input}
              value={awbInput}
              onChangeText={setAwbInput}
              placeholder="e.g. DLV123456789"
              placeholderTextColor={PAWS_THEME.muted}
            />
            <Text style={styles.shipLabel}>Courier Name</Text>
            <TextInput
              style={styles.input}
              value={courierInput}
              onChangeText={setCourierInput}
              placeholder="Delhivery / BlueDart"
              placeholderTextColor={PAWS_THEME.muted}
            />
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() =>
                  shipMutation.mutate({
                    id: item.id,
                    awb: awbInput.trim() || undefined,
                    courierName: courierInput.trim() || undefined,
                  })
                }
                disabled={shipMutation.isPending}
              >
                <Text style={styles.actionBtnText}>
                  {shipMutation.isPending ? "Shipping..." : "Confirm Shipment"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setShippingOrderId(null)}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterBar}
      >
        {FILTERS.map((status) => {
          const active = status === selectedFilter;
          return (
            <TouchableOpacity
              key={status}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setSelectedFilter(status)}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {FILTER_LABELS[status] ?? status}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={PAWS_THEME.ink} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>Unable to load seller orders.</Text>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => refetch()}>
            <Text style={styles.secondaryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderOrder}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.orderTitle}>No orders found</Text>
              <Text style={styles.metaText}>
                Orders matching this status filter will appear here.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterBar: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterChip: {
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
    backgroundColor: PAWS_THEME.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterChipActive: {
    backgroundColor: PAWS_THEME.ink,
    borderColor: PAWS_THEME.ink,
  },
  filterText: { color: PAWS_THEME.muted, fontSize: 12, fontWeight: "600" },
  filterTextActive: { color: PAWS_THEME.surface },
  listContent: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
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
    marginBottom: 8,
  },
  orderTitle: { color: PAWS_THEME.ink, fontSize: 15, fontWeight: "700" },
  statusBadge: {
    borderWidth: 1,
    borderColor: PAWS_THEME.accent,
    backgroundColor: PAWS_THEME.subtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: { color: PAWS_THEME.ink, fontSize: 11, fontWeight: "600" },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  metaText: { color: PAWS_THEME.muted, fontSize: 13 },
  priceText: {
    color: PAWS_THEME.ink,
    fontSize: 14,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  awbText: { color: PAWS_THEME.success, fontSize: 12, fontWeight: "600", marginTop: 4 },
  actionsRow: { flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" },
  actionBtn: {
    backgroundColor: PAWS_THEME.ink,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  accentBtn: { backgroundColor: PAWS_THEME.accent },
  actionBtnText: { color: PAWS_THEME.surface, fontSize: 12, fontWeight: "700" },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
    backgroundColor: PAWS_THEME.subtle,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  secondaryBtnText: { color: PAWS_THEME.ink, fontSize: 12, fontWeight: "600" },
  shipBox: {
    marginTop: 12,
    padding: 12,
    backgroundColor: PAWS_THEME.subtle,
    borderWidth: 1,
    borderColor: PAWS_THEME.border,
  },
  shipLabel: { color: PAWS_THEME.ink, fontSize: 12, fontWeight: "600", marginTop: 8, marginBottom: 4 },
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
