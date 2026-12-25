import { FlatList, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { Badge, Button, Card, EmptyState, ErrorBanner, Skeleton } from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { useMyOrdersQuery } from "../../../services/orderApi";
import { colors, formatPaise, spacing, typography } from "../../../theme/tokens";

type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

export function OrdersScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated } = useAuth();
  const ordersQuery = useMyOrdersQuery(isAuthenticated, 1, 30);

  if (ordersQuery.isLoading) {
    return (
      <View style={[styles.screen, styles.content]}>
        <Skeleton height={110} />
        <Skeleton height={110} />
      </View>
    );
  }

  if (ordersQuery.isError) {
    return (
      <View style={[styles.screen, styles.content]}>
        <ErrorBanner message="Could not load your orders." onRetry={() => void ordersQuery.refetch()} />
      </View>
    );
  }

  const orders = ordersQuery.data?.items ?? [];

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={orders}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => (
        <Card style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.mono}>{item.orderNumber}</Text>
            <Badge label={String(item.paymentStatus)} tone="accent" />
          </View>
          <View style={styles.row}>
            <Text style={styles.caption}>
              {item.subOrders.length} shipment(s)
              {item.created ? ` · ${new Date(item.created).toLocaleDateString("en-IN")}` : ""}
            </Text>
            <Text style={styles.price}>{formatPaise(item.totalPaise)}</Text>
          </View>
          <Button
            label="View Details & Track"
            variant="secondary"
            size="sm"
            onPress={() => navigation.navigate("OrderDetail", { orderId: item.id })}
          />
        </Card>
      )}
      ListEmptyComponent={
        <EmptyState
          title={t("orders.emptyTitle")}
          description={t("orders.emptyDesc")}
          actionLabel={t("cart.browseCatalog")}
          onAction={() => navigation.navigate("SearchResults", {})}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  card: { gap: spacing.sm },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  mono: { fontFamily: "DejaVu Sans Mono", fontSize: 13, fontWeight: "700", color: colors.primaryInk },
  caption: { ...typography.caption },
  price: { ...typography.price },
});
