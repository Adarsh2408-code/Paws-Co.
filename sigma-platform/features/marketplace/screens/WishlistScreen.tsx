import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, EmptyState, ErrorBanner, ProductCard, Skeleton } from '../../../components/ui';
import { useAddToCart } from '../../../services/cartApi';
import { useToggleWishlist, useWishlist } from '../../../services/wishlistApi';
import { colors, spacing, typography } from '../../../theme/tokens';
import type { ProductSummaryDto } from '../../../types/marketplace';

export interface WishlistScreenProps {
  onBack: () => void;
  onOpenProduct: (product: ProductSummaryDto) => void;
}

export function WishlistScreen({ onBack, onOpenProduct }: WishlistScreenProps) {
  const wishlistQuery = useWishlist(true);
  const toggleWishlist = useToggleWishlist();
  const addToCart = useAddToCart(true);

  const items = wishlistQuery.data ?? [];

  const handleMoveToCart = (product: ProductSummaryDto) => {
    addToCart.mutate(
      {
        productId: product.id,
        title: product.title,
        imageUrl: product.imageUrl ?? null,
        unitPricePaise: product.pricePaise,
        quantity: 1,
      },
      {
        onSuccess: () => {
          toggleWishlist.mutate({ productId: product.id, isWishlisted: true });
        },
      },
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Button title="Back" variant="ghost" size="sm" onPress={onBack} />
        <Text style={styles.headerTitle}>Wishlist</Text>
        <View style={styles.spacer} />
      </View>

      {wishlistQuery.isLoading ? (
        <View style={styles.padded}>
          <Skeleton height={220} />
        </View>
      ) : wishlistQuery.isError ? (
        <View style={styles.padded}>
          <ErrorBanner message="Could not load wishlist." onRetry={() => wishlistQuery.refetch()} />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.padded}>
          <EmptyState
            title="Your wishlist is empty"
            message="Save your favorite pet products here for quick access."
          />
        </View>
      ) : (
        <FlatList
          data={items}
          numColumns={2}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.columnWrapper}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <ProductCard product={item.product} onPress={onOpenProduct} />
              <Button
                title="Move to cart"
                variant="outline"
                size="sm"
                fullWidth
                onPress={() => handleMoveToCart(item.product)}
              />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { ...typography.heading },
  spacer: { width: 48 },
  padded: { padding: spacing.lg },
  listContent: { padding: spacing.lg, gap: spacing.md },
  columnWrapper: { gap: spacing.md },
  gridItem: { flex: 1, gap: spacing.xs },
});
