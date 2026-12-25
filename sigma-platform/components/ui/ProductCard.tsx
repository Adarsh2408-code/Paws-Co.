import { Image, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { borders, colors, formatPaise, radii, spacing, touchTarget, typography } from "../../theme/tokens";
import { Badge } from "./Badge";

export interface ProductCardProps {
  title: string;
  pricePaise: number;
  imageUrl?: string | null;
  rating?: number;
  reviewCount?: number;
  inStock?: boolean;
  stockQuantity?: number;
  isVerifiedSeller?: boolean;
  speciesLabel?: string;
  onPress: () => void;
  style?: ViewStyle;
}

export function ProductCard({
  title,
  pricePaise,
  imageUrl,
  rating = 0,
  reviewCount = 0,
  inStock = true,
  stockQuantity,
  isVerifiedSeller = false,
  speciesLabel,
  onPress,
  style,
}: ProductCardProps) {
  const isOutOfStock = !inStock || (stockQuantity !== undefined && stockQuantity <= 0);
  const isLowStock =
    !isOutOfStock && stockQuantity !== undefined && stockQuantity > 0 && stockQuantity <= 5;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${formatPaise(pricePaise)}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
    >
      <View style={styles.imageFrame}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>{speciesLabel?.toUpperCase() || "PAWS-CO."}</Text>
          </View>
        )}
        {isOutOfStock ? (
          <Badge label="Out of Stock" tone="error" style={styles.overlayBadge} />
        ) : isLowStock ? (
          <Badge label={`Only ${stockQuantity} left`} tone="warning" style={styles.overlayBadge} />
        ) : null}
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>

        <View style={styles.metaRow}>
          <Text style={styles.rating}>
            {rating > 0 ? `★ ${rating.toFixed(1)}` : "New"}
          </Text>
          {reviewCount > 0 ? <Text style={styles.reviewCount}>({reviewCount})</Text> : null}
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.price}>{formatPaise(pricePaise)}</Text>
          {isVerifiedSeller ? <Badge label="Verified" tone="success" /> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touchTarget.minHeight,
    backgroundColor: colors.surface,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    borderRadius: radii.sm,
    overflow: "hidden",
  },
  pressed: {
    opacity: 0.9,
  },
  imageFrame: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: colors.subtle,
    borderBottomWidth: borders.hairline,
    borderBottomColor: colors.border,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.sm,
  },
  placeholderText: {
    ...typography.eyebrow,
    color: colors.mutedInk,
  },
  overlayBadge: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.sm,
  },
  body: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  title: {
    ...typography.bodyStrong,
    minHeight: 40,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  rating: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.accent,
  },
  reviewCount: {
    fontSize: 12,
    color: colors.mutedInk,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  price: {
    ...typography.price,
  },
});
