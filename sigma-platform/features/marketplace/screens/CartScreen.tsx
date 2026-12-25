import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Badge, Button, Card, EmptyState } from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { useCartItemCount, useCartQuery, useGuestCartQuery } from "../../../services/cartApi";
import { colors, formatPaise, spacing, typography } from "../../../theme/tokens";

type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

export function CartScreen() {
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated } = useAuth();
  const count = useCartItemCount(isAuthenticated);
  const serverCart = useCartQuery(isAuthenticated);
  const guestCart = useGuestCartQuery();

  const hasItems = count > 0;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.eyebrow}>Paws-Co. Bag</Text>
          <Text style={styles.title}>Cart</Text>
        </View>
        <Badge label={`${count} item${count === 1 ? "" : "s"}`} tone={hasItems ? "accent" : "neutral"} />
      </View>

      {!hasItems ? (
        <EmptyState
          title="Your cart is empty"
          description="Guest cart items are stored safely on your device and merge automatically when you sign in."
          actionLabel="Explore Catalog"
          onAction={() => navigation.navigate("SearchResults", {})}
        />
      ) : isAuthenticated && serverCart.data ? (
        <Card style={styles.summaryCard}>
          <Text style={styles.heading}>Order Summary</Text>
          <View style={styles.row}>
            <Text style={styles.muted}>Subtotal</Text>
            <Text style={styles.price}>{formatPaise(serverCart.data.subtotalPaise)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.muted}>Est. Shipping</Text>
            <Text style={styles.price}>{formatPaise(serverCart.data.estimatedShippingPaise)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.muted}>Grand Total</Text>
            <Text style={styles.total}>{formatPaise(serverCart.data.grandTotalPaise)}</Text>
          </View>
          <Text style={styles.caption}>
            Multi-seller checkout controls continue in the next release.
          </Text>
        </Card>
      ) : (
        <Card style={styles.summaryCard}>
          <Text style={styles.heading}>Saved Guest Cart</Text>
          {(guestCart.data ?? []).map((item) => (
            <View key={item.variantId} style={styles.row}>
              <Text style={styles.body}>
                {item.productTitle ?? `Variant #${item.variantId}`} × {item.quantity}
              </Text>
              {item.unitPricePaise !== undefined ? (
                <Text style={styles.price}>{formatPaise(item.unitPricePaise * item.quantity)}</Text>
              ) : null}
            </View>
          ))}
          <Button
            label="Sign In to Checkout"
            onPress={() => navigation.navigate("Auth")}
            fullWidth
          />
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  eyebrow: {
    ...typography.eyebrow,
  },
  title: {
    ...typography.display,
  },
  heading: {
    ...typography.heading,
  },
  summaryCard: {
    gap: spacing.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  body: {
    ...typography.body,
  },
  muted: {
    ...typography.caption,
  },
  caption: {
    ...typography.caption,
  },
  price: {
    ...typography.price,
  },
  total: {
    ...typography.price,
    fontSize: 17,
  },
});
