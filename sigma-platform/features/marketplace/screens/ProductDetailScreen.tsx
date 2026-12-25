import React, { useMemo, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorBanner,
  Skeleton,
  TextInput,
} from '../../../components/ui';
import { useAuth } from '../../../navigation/AuthContext';
import { useAddToCart } from '../../../services/cartApi';
import {
  useCreateProductReview,
  usePincodeCheck,
  useProductDetail,
  useProductReviews,
} from '../../../services/catalogApi';
import { useToggleWishlist, useWishlist } from '../../../services/wishlistApi';
import { colors, formatPaise, radii, spacing, touchTarget, typography } from '../../../theme/tokens';
import type { ProductMediaDto, ProductVariantDto } from '../../../types/marketplace';

const SCREEN_WIDTH = Dimensions.get('window').width;

export interface ProductDetailScreenProps {
  productId: string;
  onBack: () => void;
  onOpenAuth: () => void;
}

export function ProductDetailScreen({
  productId,
  onBack,
  onOpenAuth,
}: ProductDetailScreenProps) {
  const { isAuthenticated } = useAuth();
  const detailQuery = useProductDetail(productId);
  const reviewsQuery = useProductReviews(productId);
  const wishlistQuery = useWishlist(isAuthenticated);
  const toggleWishlist = useToggleWishlist();
  const addToCart = useAddToCart(isAuthenticated);
  const createReview = useCreateProductReview(productId);

  const product = detailQuery.data;
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(undefined);
  const [pincodeInput, setPincodeInput] = useState('');
  const [submittedPincode, setSubmittedPincode] = useState('');
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);

  const pincodeQuery = usePincodeCheck(submittedPincode, Boolean(submittedPincode));

  const selectedVariant: ProductVariantDto | null = useMemo(() => {
    const variants = product?.variants ?? [];
    if (variants.length === 0) return null;
    return variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  }, [product?.variants, selectedVariantId]);

  const activePricePaise = selectedVariant?.pricePaise ?? product?.pricePaise ?? 0;
  const activeMrpPaise = selectedVariant?.mrpPaise ?? product?.mrpPaise ?? null;
  const activeSku = selectedVariant?.sku ?? product?.sku ?? 'N/A';
  const activeStockQty = selectedVariant?.stockQuantity ?? product?.stockQuantity ?? 0;
  const activeStockStatus = selectedVariant?.stockStatus ?? product?.stockStatus ?? 'InStock';
  const isOutOfStock = activeStockStatus === 'OutOfStock' || activeStockQty <= 0;

  const discountPercent =
    activeMrpPaise && activeMrpPaise > activePricePaise
      ? Math.round(((activeMrpPaise - activePricePaise) / activeMrpPaise) * 100)
      : 0;

  const isWishlisted = useMemo(
    () => (wishlistQuery.data ?? []).some((item) => item.productId === productId),
    [productId, wishlistQuery.data],
  );

  const mediaItems: ProductMediaDto[] = useMemo(() => {
    if (product?.media && product.media.length > 0) return product.media;
    if (product?.imageUrl) {
      return [{ id: 'primary', url: product.imageUrl, mediaType: 'image' }];
    }
    return [];
  }, [product]);

  const handleAddToCart = () => {
    if (!product || isOutOfStock) return;
    addToCart.mutate(
      {
        productId: product.id,
        variantId: selectedVariant?.id ?? null,
        title: selectedVariant ? `${product.title} (${selectedVariant.label})` : product.title,
        imageUrl: product.imageUrl ?? mediaItems[0]?.url ?? null,
        unitPricePaise: activePricePaise,
        quantity: 1,
      },
      {
        onSuccess: () => {
          setAddedFeedback(true);
          setTimeout(() => setAddedFeedback(false), 1800);
        },
      },
    );
  };

  const handleToggleWishlist = () => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    toggleWishlist.mutate({ productId, isWishlisted });
  };

  const handleSubmitReview = () => {
    if (!reviewComment.trim()) return;
    createReview.mutate(
      {
        rating: reviewRating,
        title: reviewTitle.trim() || undefined,
        comment: reviewComment.trim(),
      },
      {
        onSuccess: () => {
          setReviewModalVisible(false);
          setReviewTitle('');
          setReviewComment('');
          setReviewRating(5);
        },
      },
    );
  };

  if (detailQuery.isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.loadingWrap}>
          <Skeleton height={SCREEN_WIDTH - spacing.lg * 2} />
          <Skeleton height={24} width="75%" />
          <Skeleton height={20} width="40%" />
          <Skeleton height={96} />
        </View>
      </SafeAreaView>
    );
  }

  if (detailQuery.isError || !product) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.padded}>
          <Button title="Back" variant="ghost" size="sm" onPress={onBack} style={styles.backBtn} />
          <ErrorBanner
            message="Could not load product details."
            onRetry={() => detailQuery.refetch()}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Button title="Back" variant="ghost" size="sm" onPress={onBack} />
        <Pressable
          onPress={handleToggleWishlist}
          accessibilityRole="button"
          accessibilityLabel={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          style={styles.heartBtn}
        >
          <Text style={[styles.heartText, isWishlisted && styles.heartActive]}>
            {isWishlisted ? '♥' : '♡'}
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.galleryContainer}>
          {mediaItems.length > 0 ? (
            <FlatList
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              data={mediaItems}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={styles.mediaSlide}>
                  <Image
                    source={{ uri: item.url || item.cardUrl || item.thumbnailUrl || '' }}
                    style={styles.mediaImage}
                    resizeMode="cover"
                  />
                  {item.mediaType === 'video' ? (
                    <View style={styles.videoBadge}>
                      <Badge label="VIDEO" tone="primary" />
                    </View>
                  ) : null}
                </View>
              )}
            />
          ) : (
            <View style={styles.mediaPlaceholder}>
              <Text style={styles.muted}>No media available</Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          <View style={styles.metaRow}>
            <Text style={styles.brand}>{product.brand}</Text>
            {product.isVerifiedSeller ? <Badge label="Verified Seller" tone="accent" /> : null}
          </View>

          <Text style={styles.title}>{product.title}</Text>

          <View style={styles.ratingRow}>
            <Text style={styles.ratingText}>★ {product.rating.toFixed(1)}</Text>
            <Text style={styles.muted}>({product.reviewCount} reviews)</Text>
            <Badge
              label={
                isOutOfStock
                  ? 'Out of stock'
                  : activeStockStatus === 'LowStock' || activeStockQty <= 5
                    ? `Low stock (${activeStockQty})`
                    : 'In stock'
              }
              tone={
                isOutOfStock
                  ? 'error'
                  : activeStockStatus === 'LowStock' || activeStockQty <= 5
                    ? 'warning'
                    : 'success'
              }
            />
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatPaise(activePricePaise)}</Text>
            {activeMrpPaise && activeMrpPaise > activePricePaise ? (
              <Text style={styles.mrp}>{formatPaise(activeMrpPaise)}</Text>
            ) : null}
            {discountPercent > 0 ? <Badge label={`${discountPercent}% OFF`} tone="success" /> : null}
          </View>

          <Text style={styles.sku}>SKU: {activeSku}</Text>

          {product.variants.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select variant</Text>
              <View style={styles.variantRow}>
                {product.variants.map((variant) => (
                  <Chip
                    key={variant.id}
                    label={variant.label}
                    selected={selectedVariant?.id === variant.id}
                    onPress={() => setSelectedVariantId(variant.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Delivery & COD check</Text>
            <View style={styles.pincodeRow}>
              <TextInput
                placeholder="Enter 6-digit pincode"
                keyboardType="number-pad"
                maxLength={6}
                value={pincodeInput}
                onChangeText={setPincodeInput}
                containerStyle={styles.flex1}
              />
              <Button
                title="Check"
                variant="secondary"
                size="sm"
                disabled={pincodeInput.trim().length !== 6}
                loading={pincodeQuery.isFetching}
                onPress={() => setSubmittedPincode(pincodeInput.trim())}
              />
            </View>
            {pincodeQuery.data ? (
              <View style={styles.pincodeInfo}>
                <Badge
                  label={pincodeQuery.data.serviceable ? 'Serviceable' : 'Not serviceable'}
                  tone={pincodeQuery.data.serviceable ? 'success' : 'error'}
                />
                {pincodeQuery.data.codAvailable !== undefined ? (
                  <Badge
                    label={pincodeQuery.data.codAvailable ? 'COD Available' : 'Prepaid Only'}
                    tone={pincodeQuery.data.codAvailable ? 'accent' : 'warning'}
                  />
                ) : null}
                <Text style={styles.muted}>{pincodeQuery.data.message}</Text>
              </View>
            ) : null}
          </Card>

          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{product.description}</Text>
          </Card>

          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Return policy</Text>
            <Text style={styles.description}>
              {product.returnPolicy} ({product.returnWindowDays}-day return window)
            </Text>
          </Card>

          {product.isConsumable ? (
            <Card style={styles.disclaimerCard}>
              <Text style={styles.disclaimerTitle}>Consumable product notice</Text>
              <Text style={styles.disclaimerText}>
                {product.consumableDisclaimer ||
                  'For hygiene and pet safety, opened consumables cannot be returned unless damaged or expired on delivery.'}
              </Text>
            </Card>
          ) : null}

          <View style={styles.section}>
            <View style={styles.reviewHeader}>
              <Text style={styles.sectionTitle}>Customer reviews</Text>
              {product.canReview ? (
                <Button
                  title="Write a review"
                  variant="outline"
                  size="sm"
                  onPress={() => setReviewModalVisible(true)}
                />
              ) : null}
            </View>

            {reviewsQuery.isLoading ? (
              <Skeleton height={80} />
            ) : (reviewsQuery.data ?? []).length === 0 ? (
              <EmptyState
                title="No reviews yet"
                message="Verified delivered buyers can share their experience."
              />
            ) : (
              (reviewsQuery.data ?? []).map((review) => (
                <Card key={review.id} style={styles.reviewCard}>
                  <View style={styles.reviewMeta}>
                    <Text style={styles.reviewAuthor}>{review.authorName}</Text>
                    {review.isVerifiedBuyer ? (
                      <Badge label="Verified Buyer" tone="success" />
                    ) : null}
                  </View>
                  <Text style={styles.ratingText}>{'★'.repeat(review.rating)}</Text>
                  {review.title ? <Text style={styles.reviewTitle}>{review.title}</Text> : null}
                  <Text style={styles.description}>{review.comment}</Text>
                </Card>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <View style={styles.stickyFooter}>
        <Button
          title={
            isOutOfStock
              ? 'Out of stock'
              : addedFeedback
                ? 'Added to cart'
                : `Add to cart · ${formatPaise(activePricePaise)}`
          }
          fullWidth
          disabled={isOutOfStock}
          loading={addToCart.isPending}
          onPress={handleAddToCart}
        />
      </View>

      <Modal
        visible={reviewModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReviewModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setReviewModalVisible(false)}
        >
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <Text style={styles.sectionTitle}>Write a review</Text>
            <View style={styles.variantRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Chip
                  key={star}
                  label={`${star}★`}
                  selected={reviewRating === star}
                  onPress={() => setReviewRating(star)}
                />
              ))}
            </View>
            <TextInput
              label="Title (optional)"
              placeholder="Summary of your review"
              value={reviewTitle}
              onChangeText={setReviewTitle}
            />
            <TextInput
              label="Review"
              placeholder="Share details about quality and suitability..."
              value={reviewComment}
              onChangeText={setReviewComment}
              multiline
            />
            <Button
              title="Submit review"
              fullWidth
              loading={createReview.isPending}
              disabled={!reviewComment.trim()}
              onPress={handleSubmitReview}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    alignSelf: 'flex-start',
  },
  heartBtn: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartText: {
    fontSize: 24,
    color: colors.primary,
  },
  heartActive: {
    color: colors.error,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
  loadingWrap: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  padded: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  galleryContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
    backgroundColor: colors.subtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  mediaSlide: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  videoBadge: {
    position: 'absolute',
    bottom: spacing.md,
    right: spacing.md,
  },
  mediaPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    ...typography.caption,
    color: colors.accent,
    textTransform: 'uppercase',
  },
  title: {
    ...typography.title,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.accent,
  },
  muted: {
    ...typography.caption,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  price: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primary,
  },
  mrp: {
    fontSize: 15,
    color: colors.mutedInk,
    textDecorationLine: 'line-through',
  },
  sku: {
    ...typography.micro,
  },
  section: {
    gap: spacing.sm,
  },
  sectionCard: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.heading,
  },
  variantRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pincodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  pincodeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  description: {
    ...typography.body,
  },
  disclaimerCard: {
    gap: spacing.xs,
    borderColor: colors.warning,
  },
  disclaimerTitle: {
    ...typography.subheading,
    color: colors.warning,
  },
  disclaimerText: {
    ...typography.bodyMuted,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewCard: {
    gap: spacing.xs,
  },
  reviewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewAuthor: {
    ...typography.subheading,
  },
  reviewTitle: {
    ...typography.subheading,
  },
  stickyFooter: {
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(37, 46, 54, 0.45)',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: radii.md,
    borderTopRightRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
});
