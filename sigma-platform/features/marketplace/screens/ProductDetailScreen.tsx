import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorBanner,
  Skeleton,
  TextInput,
} from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { useAddToCartMutation } from "../../../services/cartApi";
import { usePincodeCheckQuery, useProductDetailQuery } from "../../../services/catalogApi";
import { useCreateReviewMutation, useProductReviewsQuery } from "../../../services/reviewApi";
import { useToggleWishlistMutation, useWishlistQuery } from "../../../services/wishlistApi";
import { borders, colors, formatPaise, radii, spacing, typography } from "../../../theme/tokens";
import {
  getApiErrorMessage,
  getApiErrorStatus,
  type ProductMediaDto,
} from "../../../types/marketplace";

type DetailRouteProp = RouteProp<RootCommerceStackParamList, "ProductDetail">;
type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

const RATING_OPTIONS = [1, 2, 3, 4, 5] as const;

export function ProductDetailScreen() {
  const route = useRoute<DetailRouteProp>();
  const navigation = useNavigation<NavProp>();
  const { width } = useWindowDimensions();
  const { isAuthenticated } = useAuth();
  const { slug } = route.params;

  const detailQuery = useProductDetailQuery(slug);
  const product = detailQuery.data;

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [pincodeInput, setPincodeInput] = useState("");
  const [checkedPincode, setCheckedPincode] = useState("");
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    if (product && product.variants.length > 0 && selectedVariantId === null) {
      setSelectedVariantId(product.variants[0].id);
    }
  }, [product, selectedVariantId]);

  const addToCart = useAddToCartMutation(isAuthenticated);
  const wishlistQuery = useWishlistQuery(isAuthenticated);
  const toggleWishlist = useToggleWishlistMutation();
  const pincodeQuery = usePincodeCheckQuery(checkedPincode, checkedPincode.length === 6);
  const reviewsQuery = useProductReviewsQuery(product?.id ?? 0, Boolean(product?.id));
  const createReview = useCreateReviewMutation(product?.id ?? 0);

  if (detailQuery.isLoading) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.scrollContent}>
        <Skeleton width="100%" height={width} />
        <Skeleton width="78%" height={24} />
        <Skeleton width="42%" height={20} />
        <Skeleton width="100%" height={110} />
      </ScrollView>
    );
  }

  if (detailQuery.isError || !product) {
    return (
      <View style={[styles.screen, styles.scrollContent]}>
        <ErrorBanner
          message="Could not load product details."
          onRetry={() => void detailQuery.refetch()}
        />
      </View>
    );
  }

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0] ?? null;

  const isWishlisted = (wishlistQuery.data ?? []).some((w) => w.productId === product.id);
  const mediaList: ProductMediaDto[] = product.media ?? [];

  const pricePaise = selectedVariant?.pricePaise ?? product.minPricePaise;
  const mrpPaise = selectedVariant?.mrpPaise ?? null;
  const discountPercent =
    mrpPaise !== null && mrpPaise > pricePaise && mrpPaise > 0
      ? Math.round(((mrpPaise - pricePaise) * 100) / mrpPaise)
      : null;

  const stockQty = selectedVariant?.stockQuantity ?? 0;
  const isOutOfStock = !selectedVariant || stockQty <= 0;
  const isLowStock = !isOutOfStock && stockQty <= 5;
  const isConsumable = product.category.returnWindowDays <= 0;

  const handleToggleWishlist = () => {
    if (!isAuthenticated) {
      navigation.navigate("Auth");
      return;
    }
    toggleWishlist.mutate(product.id, {
      onError: (err) => Alert.alert("Wishlist", getApiErrorMessage(err, "Could not update wishlist.")),
    });
  };

  const handleAddToCart = () => {
    if (!selectedVariant || isOutOfStock) return;
    addToCart.mutate(
      {
        variantId: selectedVariant.id,
        quantity: 1,
        productTitle: product.title,
        variantLabel: selectedVariant.title,
        unitPricePaise: selectedVariant.pricePaise,
      },
      {
        onSuccess: () => Alert.alert("Added to Cart", `${product.title} (${selectedVariant.title}) added.`),
        onError: (err) => Alert.alert("Cart Error", getApiErrorMessage(err, "Could not add item to cart.")),
      }
    );
  };

  const handleCheckPincode = () => {
    const cleaned = pincodeInput.replace(/\D/g, "").slice(0, 6);
    if (cleaned.length !== 6) {
      Alert.alert("Invalid Pincode", "Please enter a valid 6-digit Indian pincode.");
      return;
    }
    setCheckedPincode(cleaned);
  };

  const handleOpenReviewModal = () => {
    if (!isAuthenticated) {
      navigation.navigate("Auth");
      return;
    }
    setReviewError(null);
    setReviewModalOpen(true);
  };

  const handleSubmitReview = () => {
    setReviewError(null);
    createReview.mutate(
      {
        rating: reviewRating,
        title: reviewTitle.trim() || null,
        body: reviewBody.trim() || null,
      },
      {
        onSuccess: () => {
          setReviewModalOpen(false);
          setReviewTitle("");
          setReviewBody("");
          setReviewRating(5);
          Alert.alert("Thank you", "Your verified review has been published.");
        },
        onError: (err) => {
          const status = getApiErrorStatus(err);
          if (status === 403) {
            setReviewError(
              "Only verified buyers whose order containing this product has been delivered can write a review."
            );
          } else {
            setReviewError(getApiErrorMessage(err, "Could not submit your review."));
          }
        },
      }
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* 1:1 Swipeable Media Gallery */}
        <View style={[styles.galleryFrame, { width, height: width }]}>
          {mediaList.length > 0 ? (
            <FlatList
              data={mediaList}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => String(item.id)}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(width, 1));
                setActiveSlideIndex(idx);
              }}
              renderItem={({ item }) => {
                const imageUri = item.fullUrl ?? item.cardUrl ?? item.url ?? item.thumbUrl ?? null;
                const isVideo = item.mediaType === "Video" || item.mediaType === 1 || Boolean(item.videoUrl);
                return (
                  <View style={[styles.slide, { width, height: width }]}>
                    {imageUri ? (
                      <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
                    ) : (
                      <Text style={styles.eyebrow}>{product.category.name}</Text>
                    )}
                    {isVideo ? <Badge label="Video" tone="accent" style={styles.videoBadge} /> : null}
                  </View>
                );
              }}
            />
          ) : (
            <View style={styles.emptyMedia}>
              <Text style={styles.eyebrow}>{product.category.name}</Text>
              <Text style={styles.caption}>No media uploaded</Text>
            </View>
          )}
          {mediaList.length > 1 ? (
            <View style={styles.slideIndicator}>
              <Text style={styles.slideIndicatorText}>
                {activeSlideIndex + 1} / {mediaList.length}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.sections}>
          {/* Title, Price, Variant Selector */}
          <Card style={styles.card}>
            <View style={styles.rowWrap}>
              <Badge label={product.category.name} tone="neutral" />
              {product.brand ? <Badge label={product.brand.name} tone="accent" /> : null}
              {isOutOfStock ? (
                <Badge label="Out of Stock" tone="error" />
              ) : isLowStock ? (
                <Badge label={`Low Stock · ${stockQty} left`} tone="warning" />
              ) : (
                <Badge label="In Stock" tone="success" />
              )}
            </View>

            <Text style={styles.title}>{product.title}</Text>

            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatPaise(pricePaise)}</Text>
              {mrpPaise !== null && mrpPaise > pricePaise ? (
                <Text style={styles.mrp}>{formatPaise(mrpPaise)}</Text>
              ) : null}
              {discountPercent ? <Badge label={`${discountPercent}% OFF`} tone="success" /> : null}
            </View>

            <View style={styles.ratingRow}>
              <Text style={styles.ratingText}>
                {product.averageRating > 0 ? `★ ${product.averageRating.toFixed(1)}` : "New"}
              </Text>
              <Text style={styles.caption}>({product.ratingCount} reviews)</Text>
              {selectedVariant ? (
                <Text style={styles.skuText}>SKU: {selectedVariant.sku}</Text>
              ) : null}
            </View>

            {product.variants.length > 0 ? (
              <View style={styles.variantBlock}>
                <Text style={styles.label}>Select Variant</Text>
                <View style={styles.rowWrap}>
                  {product.variants.map((variant) => (
                    <Chip
                      key={variant.id}
                      label={variant.title}
                      selected={selectedVariant?.id === variant.id}
                      onPress={() => setSelectedVariantId(variant.id)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </Card>

          {/* Description */}
          {product.description ? (
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Details</Text>
              <Text style={styles.body}>{product.description}</Text>
              {product.dietaryTags ? (
                <View style={styles.rowWrap}>
                  {product.dietaryTags
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((tag) => (
                      <Badge key={tag} label={tag} tone="accent" />
                    ))}
                </View>
              ) : null}
            </Card>
          ) : null}

          {/* Pincode Check */}
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Delivery & COD Eligibility</Text>
            <View style={styles.pincodeRow}>
              <TextInput
                containerStyle={styles.pincodeInput}
                value={pincodeInput}
                onChangeText={(t) => setPincodeInput(t.replace(/\D/g, "").slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="Enter 6-digit pincode"
              />
              <Button label="Check" onPress={handleCheckPincode} variant="secondary" />
            </View>
            {pincodeQuery.isFetching ? (
              <Text style={styles.caption}>Checking serviceability...</Text>
            ) : pincodeQuery.isError ? (
              <ErrorBanner message="Could not check delivery for this pincode." onRetry={handleCheckPincode} />
            ) : pincodeQuery.data ? (
              <Card subtle style={styles.pincodeResult}>
                <View style={styles.rowWrap}>
                  <Badge
                    label={pincodeQuery.data.isServiceable ? "Serviceable" : "Unavailable"}
                    tone={pincodeQuery.data.isServiceable ? "success" : "error"}
                  />
                  {pincodeQuery.data.isServiceable ? (
                    <Badge
                      label={pincodeQuery.data.codAvailable ? "COD Eligible" : "Prepaid Only"}
                      tone={pincodeQuery.data.codAvailable ? "accent" : "warning"}
                    />
                  ) : null}
                </View>
                {pincodeQuery.data.isServiceable ? (
                  <Text style={styles.caption}>
                    Est. {pincodeQuery.data.estimatedDeliveryDays} day(s) via {pincodeQuery.data.courierName} ·
                    Shipping {formatPaise(pincodeQuery.data.estimatedShippingPaise)}
                  </Text>
                ) : null}
              </Card>
            ) : null}
          </Card>

          {/* Seller & Return Policy */}
          <Card style={styles.card}>
            <View style={styles.sellerHeader}>
              <View>
                <Text style={styles.eyebrow}>Sold By</Text>
                <Text style={styles.sectionTitle}>{product.seller.storeName}</Text>
              </View>
              {product.seller.isVerifiedBadge ? (
                <Badge label="Verified Seller" tone="success" />
              ) : null}
            </View>
            <View style={styles.policyDivider} />
            <Text style={styles.label}>Return Policy</Text>
            {isConsumable ? (
              <Text style={styles.caption}>
                Consumable / hygiene item — non-returnable once delivered.
              </Text>
            ) : (
              <Text style={styles.caption}>
                Eligible for return within {product.category.returnWindowDays} day(s) of delivery in unused condition.
              </Text>
            )}
          </Card>

          {/* Verified Reviews */}
          <Card style={styles.card}>
            <View style={styles.sellerHeader}>
              <Text style={styles.sectionTitle}>Verified Reviews</Text>
              <Button label="Write a Review" variant="secondary" size="sm" onPress={handleOpenReviewModal} />
            </View>

            {reviewsQuery.isLoading ? (
              <Skeleton height={72} />
            ) : reviewsQuery.isError ? (
              <ErrorBanner message="Unable to load reviews." onRetry={() => void reviewsQuery.refetch()} />
            ) : (reviewsQuery.data?.length ?? 0) === 0 ? (
              <EmptyState
                title="No reviews yet"
                description="Verified buyers can share feedback once their order is delivered."
              />
            ) : (
              <View style={styles.reviewList}>
                {reviewsQuery.data!.map((review) => (
                  <View key={review.id} style={styles.reviewItem}>
                    <View style={styles.sellerHeader}>
                      <Badge label={`★ ${review.rating} / 5`} tone="accent" />
                      <Text style={styles.caption}>
                        {new Date(review.created).toLocaleDateString("en-IN")}
                      </Text>
                    </View>
                    {review.title ? <Text style={styles.reviewTitle}>{review.title}</Text> : null}
                    {review.body ? <Text style={styles.body}>{review.body}</Text> : null}
                  </View>
                ))}
              </View>
            )}
          </Card>
        </View>
      </ScrollView>

      {/* Sticky Bottom Add-to-Cart Bar */}
      <View style={styles.stickyBar}>
        <Button
          label={isWishlisted ? "♥ Saved" : "♡ Save"}
          variant="secondary"
          onPress={handleToggleWishlist}
          loading={toggleWishlist.isPending}
          style={styles.wishlistBtn}
        />
        <Button
          label={isOutOfStock ? "Out of Stock" : `Add to Cart · ${formatPaise(pricePaise)}`}
          disabled={isOutOfStock}
          loading={addToCart.isPending}
          onPress={handleAddToCart}
          style={styles.cartBtn}
        />
      </View>

      {/* Write a Review Modal */}
      <Modal
        visible={reviewModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setReviewModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.eyebrow}>Verified Buyer</Text>
            <Text style={styles.title}>Write a Review</Text>

            {reviewError ? <ErrorBanner message={reviewError} /> : null}

            <Text style={styles.label}>Rating</Text>
            <View style={styles.rowWrap}>
              {RATING_OPTIONS.map((r) => (
                <Chip
                  key={r}
                  label={`${r} ★`}
                  selected={reviewRating === r}
                  onPress={() => setReviewRating(r)}
                />
              ))}
            </View>

            <TextInput
              label="Headline (optional)"
              value={reviewTitle}
              onChangeText={setReviewTitle}
              placeholder="Great quality kibble"
            />
            <TextInput
              label="Review (optional)"
              value={reviewBody}
              onChangeText={setReviewBody}
              placeholder="Share what your pet loved..."
              multiline
              style={styles.reviewTextArea}
            />

            <View style={styles.modalActions}>
              <Button
                label="Submit Review"
                onPress={handleSubmitReview}
                loading={createReview.isPending}
                style={styles.modalBtn}
              />
              <Button
                label="Cancel"
                variant="secondary"
                onPress={() => setReviewModalOpen(false)}
                style={styles.modalBtn}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scrollContent: {
    paddingBottom: 112,
  },
  galleryFrame: {
    backgroundColor: colors.subtle,
    borderBottomWidth: borders.hairline,
    borderBottomColor: colors.border,
    position: "relative",
  },
  slide: {
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  emptyMedia: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  videoBadge: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
  },
  slideIndicator: {
    position: "absolute",
    bottom: spacing.md,
    right: spacing.md,
    backgroundColor: colors.primaryInk,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  slideIndicatorText: {
    color: colors.inverseInk,
    fontSize: 11,
    fontWeight: "700",
  },
  sections: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    gap: spacing.md,
  },
  rowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    alignItems: "center",
  },
  eyebrow: {
    ...typography.eyebrow,
  },
  title: {
    ...typography.title,
  },
  sectionTitle: {
    ...typography.heading,
  },
  label: {
    ...typography.label,
  },
  body: {
    ...typography.body,
  },
  caption: {
    ...typography.caption,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  price: {
    ...typography.price,
    fontSize: 22,
  },
  mrp: {
    ...typography.caption,
    textDecorationLine: "line-through",
    fontVariant: ["tabular-nums"],
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  ratingText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.accent,
  },
  skuText: {
    ...typography.caption,
    marginLeft: "auto",
  },
  variantBlock: {
    gap: spacing.sm,
  },
  pincodeRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
  },
  pincodeInput: {
    flex: 1,
  },
  pincodeResult: {
    gap: spacing.xs,
  },
  sellerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  policyDivider: {
    height: borders.hairline,
    backgroundColor: colors.border,
  },
  reviewList: {
    gap: spacing.md,
  },
  reviewItem: {
    borderTopWidth: borders.hairline,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  reviewTitle: {
    ...typography.bodyStrong,
  },
  stickyBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: borders.hairline,
    borderTopColor: colors.border,
  },
  wishlistBtn: {
    minWidth: 100,
  },
  cartBtn: {
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: "flex-end",
    padding: spacing.lg,
  },
  modalCard: {
    gap: spacing.md,
  },
  reviewTextArea: {
    minHeight: 88,
    textAlignVertical: "top",
  },
  modalActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  modalBtn: {
    flex: 1,
  },
});
