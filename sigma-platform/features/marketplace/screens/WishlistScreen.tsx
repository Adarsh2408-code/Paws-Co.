import { Alert, FlatList, StyleSheet, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Button, EmptyState, ErrorBanner, ProductCard, Skeleton } from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { useRemoveWishlistMutation, useWishlistQuery } from "../../../services/wishlistApi";
import { colors, spacing } from "../../../theme/tokens";
import { getApiErrorMessage } from "../../../types/marketplace";

type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

export function WishlistScreen() {
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated } = useAuth();
  const wishlistQuery = useWishlistQuery(isAuthenticated);
  const removeItem = useRemoveWishlistMutation();

  if (wishlistQuery.isLoading) {
    return (
      <View style={[styles.screen, styles.content]}>
        <Skeleton height={220} />
      </View>
    );
  }

  if (wishlistQuery.isError) {
    return (
      <View style={[styles.screen, styles.content]}>
        <ErrorBanner message="Could not load wishlist." onRetry={() => void wishlistQuery.refetch()} />
      </View>
    );
  }

  const items = wishlistQuery.data ?? [];

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items}
      numColumns={2}
      columnWrapperStyle={styles.columnWrapper}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => (
        <View style={styles.cell}>
          <ProductCard
            title={item.title}
            pricePaise={item.minPricePaise}
            onPress={() => navigation.navigate("ProductDetail", { slug: item.slug, title: item.title })}
          />
          <View style={styles.actions}>
            <Button
              label="Move to Cart"
              size="sm"
              fullWidth
              onPress={() => navigation.navigate("ProductDetail", { slug: item.slug, title: item.title })}
            />
            <Button
              label="Remove"
              size="sm"
              variant="secondary"
              fullWidth
              onPress={() =>
                removeItem.mutate(item.productId, {
                  onError: (err) => Alert.alert("Error", getApiErrorMessage(err, "Could not remove item.")),
                })
              }
            />
          </View>
        </View>
      )}
      ListEmptyComponent={
        <EmptyState
          title="Your wishlist is empty"
          description="Save products from any product page to find them quickly later."
          actionLabel="Explore Catalog"
          onAction={() => navigation.navigate("SearchResults", {})}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  columnWrapper: { gap: spacing.md },
  cell: { flex: 1, gap: spacing.xs },
  actions: { gap: spacing.xs },
});
