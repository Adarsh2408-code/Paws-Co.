import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  Chip,
  EmptyState,
  ErrorBanner,
  ProductCard,
  Skeleton,
  TextInput,
} from '../../../components/ui';
import { useInfiniteProducts } from '../../../services/catalogApi';
import { colors, radii, spacing, touchTarget, typography } from '../../../theme/tokens';
import type {
  BreedSize,
  LifeStage,
  ProductSortOption,
  ProductSummaryDto,
  Species,
} from '../../../types/marketplace';

const LIFE_STAGES: LifeStage[] = ['Puppy', 'Kitten', 'Adult', 'Senior', 'AllStages'];
const BREED_SIZES: BreedSize[] = ['Small', 'Medium', 'Large', 'Giant', 'AllSizes'];
const RATING_OPTIONS: number[] = [4, 3, 2];
const SORT_OPTIONS: Array<{ value: ProductSortOption; label: string }> = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating_desc', label: 'Top Rated' },
  { value: 'newest', label: 'Newest' },
];

export interface SearchResultsScreenProps {
  initialQuery?: string;
  initialSpecies?: Species;
  initialCategoryId?: string;
  initialCategoryName?: string;
  onBack?: () => void;
  onOpenProduct?: (product: ProductSummaryDto) => void;
}

export function SearchResultsScreen({
  initialQuery = '',
  initialSpecies,
  initialCategoryId,
  initialCategoryName,
  onBack,
  onOpenProduct,
}: SearchResultsScreenProps) {
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [species] = useState<Species | undefined>(initialSpecies);
  const [categoryId] = useState<string | undefined>(initialCategoryId);
  const [brand, setBrand] = useState<string>('');
  const [lifeStage, setLifeStage] = useState<LifeStage | undefined>(undefined);
  const [breedSize, setBreedSize] = useState<BreedSize | undefined>(undefined);
  const [minPriceRupees, setMinPriceRupees] = useState<string>('');
  const [maxPriceRupees, setMaxPriceRupees] = useState<string>('');
  const [minRating, setMinRating] = useState<number | undefined>(undefined);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<ProductSortOption>('relevance');
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const minPricePaise = minPriceRupees.trim()
    ? Math.max(0, Number(minPriceRupees.trim())) * 100
    : undefined;
  const maxPricePaise = maxPriceRupees.trim()
    ? Math.max(0, Number(maxPriceRupees.trim())) * 100
    : undefined;

  const productsQuery = useInfiniteProducts({
    query: appliedQuery.trim() || undefined,
    species,
    categoryId,
    brand: brand.trim() || undefined,
    lifeStage,
    breedSize,
    minPricePaise: Number.isFinite(minPricePaise) ? minPricePaise : undefined,
    maxPricePaise: Number.isFinite(maxPricePaise) ? maxPricePaise : undefined,
    minRating,
    inStockOnly: inStockOnly || undefined,
    sortBy,
    pageSize: 20,
  });

  const products = useMemo(() => {
    return productsQuery.data?.pages.flatMap((page) => page.items ?? []) ?? [];
  }, [productsQuery.data]);

  const activeFilterCount = [
    brand.trim(),
    lifeStage,
    breedSize,
    minPriceRupees.trim(),
    maxPriceRupees.trim(),
    minRating,
    inStockOnly ? '1' : '',
  ].filter(Boolean).length;

  const clearFilters = () => {
    setBrand('');
    setLifeStage(undefined);
    setBreedSize(undefined);
    setMinPriceRupees('');
    setMaxPriceRupees('');
    setMinRating(undefined);
    setInStockOnly(false);
    setSortBy('relevance');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.topRow}>
          {onBack ? (
            <Button title="Back" variant="ghost" size="sm" onPress={onBack} />
          ) : null}
          <Text style={styles.headerTitle} numberOfLines={1}>
            {initialCategoryName ?? (species ? `${species} Products` : 'Search')}
          </Text>
          <Button
            title={activeFilterCount > 0 ? `Filters (${activeFilterCount})` : 'Filters'}
            variant="outline"
            size="sm"
            onPress={() => setFilterModalVisible(true)}
          />
        </View>

        <TextInput
          placeholder="Search products..."
          value={queryInput}
          onChangeText={setQueryInput}
          returnKeyType="search"
          onSubmitEditing={() => setAppliedQuery(queryInput)}
          rightSlot={
            <Button
              title="Go"
              size="sm"
              onPress={() => setAppliedQuery(queryInput)}
            />
          }
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortRow}
        >
          {SORT_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={sortBy === option.value}
              onPress={() => setSortBy(option.value)}
            />
          ))}
        </ScrollView>
      </View>

      {productsQuery.isLoading ? (
        <View style={styles.loadingGrid}>
          {[0, 1, 2, 3].map((idx) => (
            <View key={idx} style={styles.loadingCard}>
              <Skeleton height={160} />
              <Skeleton height={14} width="80%" />
              <Skeleton height={14} width="45%" />
            </View>
          ))}
        </View>
      ) : productsQuery.isError ? (
        <View style={styles.padded}>
          <ErrorBanner
            message="Failed to load search results."
            onRetry={() => productsQuery.refetch()}
          />
        </View>
      ) : products.length === 0 ? (
        <View style={styles.padded}>
          <EmptyState
            title="No matching products"
            message="Try adjusting your keyword or clearing some filters."
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        </View>
      ) : (
        <FlatList
          data={products}
          numColumns={2}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.columnWrapper}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <ProductCard
                product={item}
                onPress={(product) => onOpenProduct?.(product)}
              />
            </View>
          )}
          onEndReached={() => {
            if (productsQuery.hasNextPage && !productsQuery.isFetchingNextPage) {
              void productsQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            productsQuery.isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : null
          }
        />
      )}

      <Modal
        visible={filterModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setFilterModalVisible(false)}
        >
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filters</Text>
              <Button title="Reset" variant="ghost" size="sm" onPress={clearFilters} />
            </View>

            <ScrollView contentContainerStyle={styles.sheetBody}>
              <TextInput
                label="Brand"
                placeholder="e.g. Royal Canin"
                value={brand}
                onChangeText={setBrand}
              />

              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Life stage</Text>
                <View style={styles.chipWrap}>
                  {LIFE_STAGES.map((stage) => (
                    <Chip
                      key={stage}
                      label={stage === 'AllStages' ? 'All stages' : stage}
                      selected={lifeStage === stage}
                      onPress={() =>
                        setLifeStage((prev) => (prev === stage ? undefined : stage))
                      }
                    />
                  ))}
                </View>
              </View>

              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Breed size</Text>
                <View style={styles.chipWrap}>
                  {BREED_SIZES.map((size) => (
                    <Chip
                      key={size}
                      label={size === 'AllSizes' ? 'All sizes' : size}
                      selected={breedSize === size}
                      onPress={() =>
                        setBreedSize((prev) => (prev === size ? undefined : size))
                      }
                    />
                  ))}
                </View>
              </View>

              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Price range (₹)</Text>
                <View style={styles.priceRangeRow}>
                  <TextInput
                    placeholder="Min"
                    keyboardType="number-pad"
                    value={minPriceRupees}
                    onChangeText={setMinPriceRupees}
                    containerStyle={styles.priceInput}
                  />
                  <TextInput
                    placeholder="Max"
                    keyboardType="number-pad"
                    value={maxPriceRupees}
                    onChangeText={setMaxPriceRupees}
                    containerStyle={styles.priceInput}
                  />
                </View>
              </View>

              <View style={styles.filterGroup}>
                <Text style={styles.filterLabel}>Minimum rating</Text>
                <View style={styles.chipWrap}>
                  {RATING_OPTIONS.map((rating) => (
                    <Chip
                      key={rating}
                      label={`${rating}★ & up`}
                      selected={minRating === rating}
                      onPress={() =>
                        setMinRating((prev) => (prev === rating ? undefined : rating))
                      }
                    />
                  ))}
                </View>
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.filterLabel}>In stock only</Text>
                <Switch
                  value={inStockOnly}
                  onValueChange={setInStockOnly}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.surface}
                />
              </View>
            </ScrollView>

            <View style={styles.sheetFooter}>
              <Button
                title="Apply filters"
                fullWidth
                onPress={() => setFilterModalVisible(false)}
              />
            </View>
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
  header: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.canvas,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerTitle: {
    ...typography.heading,
    flex: 1,
  },
  sortRow: {
    gap: spacing.sm,
  },
  padded: {
    padding: spacing.lg,
  },
  loadingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.lg,
    gap: spacing.md,
  },
  loadingCard: {
    width: '47%',
    gap: spacing.xs,
  },
  listContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  columnWrapper: {
    gap: spacing.md,
  },
  gridItem: {
    flex: 1,
  },
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(37, 46, 54, 0.45)',
  },
  sheet: {
    maxHeight: '85%',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: radii.md,
    borderTopRightRadius: radii.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetTitle: {
    ...typography.heading,
  },
  sheetBody: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  filterGroup: {
    gap: spacing.sm,
  },
  filterLabel: {
    ...typography.subheading,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  priceRangeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  priceInput: {
    flex: 1,
  },
  switchRow: {
    minHeight: touchTarget.minHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetFooter: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
