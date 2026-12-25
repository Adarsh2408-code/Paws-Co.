import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRoute, type RouteProp } from "@react-navigation/native";
import { Badge, Button, Card, ErrorBanner, Skeleton } from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { useAddToCartMutation } from "../../../services/cartApi";
import { useProductDetailQuery } from "../../../services/catalogApi";
import { borders, colors, formatPaise, spacing, typography } from "../../../theme/tokens";

type DetailRouteProp = RouteProp<RootCommerceStackParamList, "ProductDetail">;

export function ProductDetailScreen() {
  const route = useRoute<DetailRouteProp>();
  const { slug } = route.params;
  const { isAuthenticated } = useAuth();

  const detailQuery = useProductDetailQuery(slug);
  const addToCart = useAddToCartMutation(isAuthenticated);

  if (detailQuery.isLoading) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Skeleton width="100%" height={300} />
        <Skeleton width="75%" height={24} />
        <Skeleton width="40%" height={20} />
        <Skeleton width="100%" height={100} />
      </ScrollView>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <View style={[styles.screen, styles.content]}>
        <ErrorBanner
          message="Could not load product details."
          onRetry={() => void detailQuery.refetch()}
        />
      </View>
    );
  }

  const product = detailQuery.data;
  const primaryImage =
    product.media[0]?.fullUrl ?? product.media[0]?.cardUrl ?? product.media[0]?.url ?? null;
  const primaryVariant = product.variants[0];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.imageFrame}>
        {primaryImage ? (
          <Image source={{ uri: primaryImage }} style={styles.image} resizeMode="cover" />
        ) : (
          <Text style={styles.eyebrow}>{product.category.name}</Text>
        )}
      </View>

      <Card style={styles.card}>
        <View style={styles.badges}>
          <Badge label={product.category.name} tone="neutral" />
          {product.seller.isVerifiedBadge ? <Badge label="Verified Seller" tone="success" /> : null}
        </View>
        <Text style={styles.title}>{product.title}</Text>
        <Text style={styles.price}>{formatPaise(product.minPricePaise)}</Text>
        <Text style={styles.caption}>
          Sold by {product.seller.storeName} ·{" "}
          {product.averageRating > 0 ? `★ ${product.averageRating.toFixed(1)}` : "New"} (
          {product.ratingCount})
        </Text>
        {product.description ? <Text style={styles.body}>{product.description}</Text> : null}

        {primaryVariant ? (
          <Button
            label={
              primaryVariant.stockQuantity > 0
                ? `Add to Cart · ${primaryVariant.title}`
                : "Out of Stock"
            }
            disabled={primaryVariant.stockQuantity <= 0}
            loading={addToCart.isPending}
            fullWidth
            onPress={() =>
              addToCart.mutate({
                variantId: primaryVariant.id,
                quantity: 1,
                productTitle: product.title,
                variantLabel: primaryVariant.title,
                unitPricePaise: primaryVariant.pricePaise,
              })
            }
          />
        ) : null}
      </Card>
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
  imageFrame: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: colors.subtle,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  card: {
    gap: spacing.md,
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  eyebrow: {
    ...typography.eyebrow,
  },
  title: {
    ...typography.title,
  },
  price: {
    ...typography.price,
    fontSize: 20,
  },
  caption: {
    ...typography.caption,
  },
  body: {
    ...typography.body,
  },
});
