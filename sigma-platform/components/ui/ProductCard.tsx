import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, formatPaise, radii, spacing } from '../../theme/tokens';
import type { ProductSummaryDto } from '../../types/marketplace';
import { Badge } from './Badge';

export interface ProductCardProps {
  product: ProductSummaryDto;
  onPress: (product: ProductSummaryDto) => void;
  style?: StyleProp<ViewStyle>;
}

export function ProductCard({ product, onPress, style }: ProductCardProps) {
  const isOutOfStock = product.stockStatus === 'OutOfStock' || product.stockQuantity <= 0;
  const isLowStock = !isOutOfStock && (product.stockStatus === 'LowStock' || product.stockQuantity <= 5);

  const stockLabel = isOutOfStock
    ? 'Out of stock'
    : isLowStock
      ? 'Low stock'
      : 'In stock';

  const stockTone = isOutOfStock ? 'error' : isLowStock ? 'warning' : 'success';

  return (
    <Pressable
      onPress={() => onPress(product)}
      accessibilityRole="button"
      accessibilityLabel={`${product.title}, ${formatPaise(product.pricePaise)}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
    >
      <View style={styles.imageWrapper}>
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderText}>No image</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {product.title}
        </Text>

        <View style={styles.ratingRow}>
          <Text style={styles.ratingText}>★ {product.rating.toFixed(1)}</Text>
          <Text style={styles.reviewCount}>({product.reviewCount})</Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatPaise(product.pricePaise)}</Text>
          {product.mrpPaise && product.mrpPaise > product.pricePaise ? (
            <Text style={styles.mrp}>{formatPaise(product.mrpPaise)}</Text>
          ) : null}
        </View>

        <View style={styles.badgeRow}>
          <Badge label={stockLabel} tone={stockTone} />
          {product.isVerifiedSeller ? (
            <Badge label="Verified Seller" tone="accent" />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  pressed: {
    backgroundColor: colors.subtle,
  },
  imageWrapper: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.subtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: 12,
    color: colors.mutedInk,
  },
  body: {
    padding: spacing.sm,
    gap: spacing.xs,
  },
  title: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.primary,
    minHeight: 36,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
  },
  reviewCount: {
    fontSize: 12,
    color: colors.mutedInk,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  mrp: {
    fontSize: 12,
    color: colors.mutedInk,
    textDecorationLine: 'line-through',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 2,
  },
});
