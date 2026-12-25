import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Badge, Button, Card } from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { useAddressesQuery } from "../../../services/addressApi";
import { useMyOrdersQuery } from "../../../services/orderApi";
import { useMyPetsQuery } from "../../../services/petProfileApi";
import { useWishlistQuery } from "../../../services/wishlistApi";
import { borders, colors, spacing, touchTarget, typography } from "../../../theme/tokens";
import { getAuthRoles } from "../../../utils/authRoles";

type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

export function AccountScreen() {
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated, user, token, roles, signOut } = useAuth();

  const combinedRoles = [
    ...roles.map((r) => r.trim().toLowerCase()),
    ...getAuthRoles(user, token),
  ];
  const isSeller = combinedRoles.includes("seller") || combinedRoles.includes("sellerstaff");

  const ordersQuery = useMyOrdersQuery(isAuthenticated, 1, 5);
  const addressesQuery = useAddressesQuery(isAuthenticated);
  const wishlistQuery = useWishlistQuery(isAuthenticated);
  const petsQuery = useMyPetsQuery(isAuthenticated);

  if (!isAuthenticated) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Text style={styles.eyebrow}>Paws-Co. Account</Text>
          <Text style={styles.title}>Sign in to manage orders & pets</Text>
          <Text style={styles.muted}>
            Track orders, save delivery addresses, build pet profiles for personalized shelves, and keep your wishlist synced.
          </Text>
          <Button label="Sign In / Create Account" onPress={() => navigation.navigate("Auth")} fullWidth />
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrow}>Signed In</Text>
            <Text style={styles.title}>{user?.fullName || user?.userName || "Pet Parent"}</Text>
            {user?.email ? <Text style={styles.muted}>{user.email}</Text> : null}
          </View>
          {isSeller ? <Badge label="Seller" tone="success" /> : <Badge label="Buyer" tone="accent" />}
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Your Account</Text>

        <Pressable style={styles.menuRow} onPress={() => navigation.navigate("Orders")}>
          <Text style={styles.rowLabel}>Orders</Text>
          <Badge label={`${ordersQuery.data?.totalCount ?? 0}`} tone="neutral" />
        </Pressable>
        <Pressable style={styles.menuRow} onPress={() => navigation.navigate("Addresses")}>
          <Text style={styles.rowLabel}>Addresses</Text>
          <Badge label={`${addressesQuery.data?.length ?? 0}`} tone="neutral" />
        </Pressable>
        <Pressable style={styles.menuRow} onPress={() => navigation.navigate("Wishlist")}>
          <Text style={styles.rowLabel}>Wishlist</Text>
          <Badge label={`${wishlistQuery.data?.length ?? 0}`} tone="neutral" />
        </Pressable>
        <Pressable style={[styles.menuRow, styles.menuRowLast]} onPress={() => navigation.navigate("PetProfiles")}>
          <Text style={styles.rowLabel}>My Pets</Text>
          <Badge label={`${petsQuery.data?.length ?? 0}`} tone="accent" />
        </Pressable>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.eyebrow}>Marketplace</Text>
        {isSeller ? (
          <>
            <Text style={styles.sectionTitle}>Seller Dashboard</Text>
            <Text style={styles.muted}>
              Manage sub-orders, AWB shipments, KYC status, and quick stock/price updates.
            </Text>
            <Button
              label="Open Seller Dashboard"
              onPress={() => navigation.navigate("SellerDashboard")}
              fullWidth
            />
          </>
        ) : (
          <>
            <Text style={styles.sectionTitle}>Become a Seller</Text>
            <Text style={styles.muted}>
              Submit your PAN and pickup address KYC (GSTIN optional) to sell on Paws-Co.
            </Text>
            <Button
              label="Apply for Seller KYC"
              variant="accent"
              onPress={() => navigation.navigate("SellerKyc")}
              fullWidth
            />
          </>
        )}
      </Card>

      <Button label="Sign Out" variant="secondary" onPress={() => void signOut()} fullWidth />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  card: { gap: spacing.md },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: spacing.sm },
  eyebrow: { ...typography.eyebrow },
  title: { ...typography.title },
  sectionTitle: { ...typography.heading },
  muted: { ...typography.caption },
  menuRow: {
    minHeight: touchTarget.minHeight,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.md,
    borderBottomWidth: borders.hairline,
    borderBottomColor: colors.border,
  },
  menuRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
  rowLabel: { ...typography.bodyStrong },
});
