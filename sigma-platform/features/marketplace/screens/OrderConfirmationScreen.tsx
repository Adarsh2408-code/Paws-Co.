import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Badge, Button, Card } from "../../../components/ui";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { borders, colors, formatPaise, spacing, typography } from "../../../theme/tokens";

type ConfirmationRouteProp = RouteProp<RootCommerceStackParamList, "OrderConfirmation">;
type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

export function OrderConfirmationScreen() {
  const route = useRoute<ConfirmationRouteProp>();
  const navigation = useNavigation<NavProp>();
  const { order } = route.params;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <Badge label="Order Placed" tone="success" />
        <Text style={styles.title}>Thank you for your order</Text>
        <Text style={styles.caption}>Order Number</Text>
        <Text style={styles.orderNumber}>{order.orderNumber}</Text>

        <View style={styles.divider} />

        <View style={styles.kvRow}>
          <Text style={styles.caption}>Total Paid / Payable</Text>
          <Text style={styles.price}>{formatPaise(order.totalPaise)}</Text>
        </View>
        <View style={styles.kvRow}>
          <Text style={styles.caption}>Payment Status</Text>
          <Badge label={String(order.paymentStatus)} tone="accent" />
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Shipment Split ({order.subOrders.length})</Text>
        {order.subOrders.map((sub) => (
          <View key={sub.id} style={styles.subOrderRow}>
            <View>
              <Text style={styles.mono}>{sub.subOrderNumber}</Text>
              <Text style={styles.caption}>Seller #{sub.sellerProfileId}</Text>
            </View>
            <View style={styles.rightCol}>
              <Badge label={sub.status} tone="neutral" />
              <Text style={styles.priceSm}>{formatPaise(sub.totalPaise)}</Text>
            </View>
          </View>
        ))}
      </Card>

      <Button
        label="Track Order"
        fullWidth
        onPress={() => navigation.replace("OrderDetail", { orderId: order.id })}
      />
      <Button
        label="Continue Shopping"
        variant="secondary"
        fullWidth
        onPress={() => navigation.navigate("Tabs", { screen: "Home" })}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  card: { gap: spacing.md },
  title: { ...typography.display },
  sectionTitle: { ...typography.heading },
  caption: { ...typography.caption },
  orderNumber: {
    fontFamily: "DejaVu Sans Mono",
    fontSize: 18,
    fontWeight: "700",
    color: colors.primaryInk,
    backgroundColor: colors.subtle,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    padding: spacing.md,
  },
  mono: {
    fontFamily: "DejaVu Sans Mono",
    fontSize: 12,
    fontWeight: "700",
    color: colors.primaryInk,
  },
  divider: { height: borders.hairline, backgroundColor: colors.border },
  kvRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  price: { ...typography.price, fontSize: 19 },
  priceSm: { ...typography.price, fontSize: 13 },
  subOrderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderBottomWidth: borders.hairline,
    borderBottomColor: colors.border,
  },
  rightCol: { alignItems: "flex-end", gap: spacing.xs },
});
