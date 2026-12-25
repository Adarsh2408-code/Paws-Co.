import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorBanner,
  ProductCard,
  Skeleton,
  TextInput,
} from "../../../components/ui";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import {
  useBrandsQuery,
  useInfiniteProductSearchQuery,
} from "../../../services/catalogApi";
import { borders, colors, parseRupeesToPaise, spacing, typography } from "../../../theme/tokens";
import {
  getCatalogItemId,
  normalizeSpeciesLabel,
  PET_BREED_SIZE_OPTIONS,
  PET_LIFE_STAGE_OPTIONS,
  PET_SPECIES_OPTIONS,
  SPECIES_DISPLAY_LABELS,
  type CatalogSortOption,
} from "../../../types/marketplace";

type SearchRouteProp = RouteProp<RootCommerceStackParamList, "SearchResults">;
type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

const SORT_OPTIONS: ReadonlyArray<{ value: CatalogSortOption; label: string }> = [
  { value: "relevance", label: "Relevance" },
  { value: "rating_desc", label: "Top Rated" },
  { value: "price_asc", label: "Price: Low → High" },
  { value: "price_desc", label: "Price: High → Low" },
  { value: "newest", label: "Newest" },
];

export function SearchResultsScreen() {
  const route = useRoute<SearchRouteProp>();
  const navigation = useNavigation<NavProp>();
  const initial = route.params ?? {};

  const [queryInput, setQueryInput] = useState(initial.q ?? "");
  const [appliedQuery, setAppliedQuery] = useState(initial.q ?? "");
  const [species, setSpecies] = useState<string | undefined>(initial.species);
  const [brandId, setBrandId] = useState<number | undefined>(undefined);
  const [lifeStage, setLifeStage] = useState<string | undefined>(initial.lifeStage);
  const [breedSize, setBreedSize] = useState<string | undefined>(undefined);
  const [minPriceInr, setMinPriceInr] = useState("");
  const [maxPriceInr, setMaxPriceInr] = useState("");
  const [minRating, setMinRating] = useState<number | undefined>(undefined);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<CatalogSortOption>(initial.sort ?? "relevance");
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  const brandsQuery = useBrandsQuery();

  const searchParams = useMemo(
    () => ({
      q: appliedQuery.trim() || undefined,
      species,
      categoryId: initial.categoryId,
      categorySlug: initial.categorySlug,
      brandId,
      lifeStage,
      breedSize,
      dietaryTag: initial.dietaryTag,
      minPricePaise: minPriceInr.trim() ? parseRupeesToPaise(minPriceInr) ?? undefined : undefined,
      maxPricePaise: maxPriceInr.trim() ? parseRupeesToPaise(maxPriceInr) ?? undefined : undefined,
      minRating,
      inStockOnly,
      sort,
      pageSize: 20,
    }),
    [
      appliedQuery,
      species,
      initial.categoryId,
      initial.categorySlug,
      initial.dietaryTag,
      brandId,
      lifeStage,
      breedSize,
      minPriceInr,
      maxPriceInr,
      minRating,
      inStockOnly,
      sort,
    ]
  );

  const searchQuery = useInfiniteProductSearchQuery(searchParams);

  const products = useMemo(
    () => (searchQuery.data?.pages ?? []).flatMap((p) => p.items),
    [searchQuery.data]
  );
  const totalCount = searchQuery.data?.pages[0]?.totalCount ?? 0;

  const activeFilterCount =
    Number(Boolean(species)) +
    Number(Boolean(brandId)) +
    Number(Boolean(lifeStage)) +
    Number(Boolean(breedSize)) +
    Number(Boolean(minPriceInr.trim())) +
    Number(Boolean(maxPriceInr.trim())) +
    Number(Boolean(minRating)) +
    Number(inStockOnly);

  const clearFilters = () => {
    setSpecies(undefined);
    setBrandId(undefined);
    setLifeStage(undefined);
    setBreedSize(undefined);
    setMinPriceInr("");
    setMaxPriceInr("");
    setMinRating(undefined);
    setInStockOnly(false);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.searchRow}>
          <TextInput
            containerStyle={styles.searchInput}
            value={queryInput}
            onChangeText={setQueryInput}
            placeholder="Search products..."
            returnKeyType="search"
            onSubmitEditing={() => setAppliedQuery(queryInput)}
          />
          <Button label="Search" onPress={() => setAppliedQuery(queryInput)} />
        </View>

        <View style={styles.controlRow}>
          <Button
            label={activeFilterCount > 0 ? `Filters (${activeFilterCount})` : "Filters"}
            variant="secondary"
            size="sm"
            onPress={() => setFilterOpen(true)}
          />
          <Button
            label={`Sort: ${SORT_OPTIONS.find((s) => s.value === sort)?.label ?? "Relevance"}`}
            variant="secondary"
            size="sm"
            onPress={() => setSortOpen(true)}
          />
          <Text style={styles.countText}>{totalCount} items</Text>
        </View>
      </View>

      {searchQuery.isError ? (
        <View style={styles.padded}>
          <ErrorBanner
            message="Failed to fetch catalog results."
            onRetry={() => void searchQuery.refetch()}
          />
        </View>
      ) : searchQuery.isLoading ? (
        <View style={styles.skeletonGrid}>
          {[1, 2, 3, 4].map((k) => (
            <View key={k} style={styles.gridCol}>
              <Skeleton width="100%" height={180} />
              <Skeleton width="80%" height={14} style={styles.skelGap} />
              <Skeleton width="50%" height={14} style={styles.skelGap} />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={products}
          numColumns={2}
          keyExtractor={(item) => String(getCatalogItemId(item) || item.slug)}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          onEndReached={() => {
            if (searchQuery.hasNextPage && !searchQuery.isFetchingNextPage) {
              void searchQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <ProductCard
              title={item.title}
              pricePaise={item.minPricePaise}
              imageUrl={item.thumbnailUrl}
              rating={item.averageRating}
              reviewCount={item.reviewCount}
              inStock={item.inStock}
              stockQuantity={item.stockQuantity}
              isVerifiedSeller={item.isVerifiedSeller}
              speciesLabel={normalizeSpeciesLabel(item.species)}
              onPress={() =>
                navigation.navigate("ProductDetail", { slug: item.slug, title: item.title })
              }
              style={styles.gridCard}
            />
          )}
          ListFooterComponent={
            searchQuery.isFetchingNextPage ? (
              <ActivityIndicator color={colors.primaryInk} style={styles.footerLoader} />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              title="No matching products"
              description="Try clearing a filter or searching with broader keywords."
              actionLabel={activeFilterCount > 0 ? "Clear Filters" : undefined}
              onAction={activeFilterCount > 0 ? clearFilters : undefined}
            />
          }
        />
      )}

      {/* Filter Bottom Sheet */}
      <Modal
        visible={filterOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.sheetCard}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filter Catalog</Text>
              <Button label="Reset" variant="ghost" size="sm" onPress={clearFilters} />
            </View>

            <ScrollView contentContainerStyle={styles.sheetScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.groupLabel}>Species</Text>
              <View style={styles.wrapRow}>
                {PET_SPECIES_OPTIONS.map((opt) => (
                  <Chip
                    key={opt}
                    label={SPECIES_DISPLAY_LABELS[opt]}
                    selected={species?.toLowerCase() === opt.toLowerCase()}
                    onPress={() => setSpecies(species?.toLowerCase() === opt.toLowerCase() ? undefined : opt)}
                  />
                ))}
              </View>

              <Text style={styles.groupLabel}>Life Stage</Text>
              <View style={styles.wrapRow}>
                {PET_LIFE_STAGE_OPTIONS.map((opt) => (
                  <Chip
                    key={opt}
                    label={opt}
                    selected={lifeStage === opt}
                    onPress={() => setLifeStage(lifeStage === opt ? undefined : opt)}
                  />
                ))}
              </View>

              <Text style={styles.groupLabel}>Breed Size</Text>
              <View style={styles.wrapRow}>
                {PET_BREED_SIZE_OPTIONS.map((opt) => (
                  <Chip
                    key={opt}
                    label={opt}
                    selected={breedSize === opt}
                    onPress={() => setBreedSize(breedSize === opt ? undefined : opt)}
                  />
                ))}
              </View>

              {(brandsQuery.data?.length ?? 0) > 0 ? (
                <>
                  <Text style={styles.groupLabel}>Brand</Text>
                  <View style={styles.wrapRow}>
                    {brandsQuery.data!.map((b) => (
                      <Chip
                        key={b.id}
                        label={b.name}
                        selected={brandId === b.id}
                        onPress={() => setBrandId(brandId === b.id ? undefined : b.id)}
                      />
                    ))}
                  </View>
                </>
              ) : null}

              <Text style={styles.groupLabel}>Price Range (₹)</Text>
              <View style={styles.priceRow}>
                <TextInput
                  containerStyle={styles.priceInput}
                  value={minPriceInr}
                  onChangeText={setMinPriceInr}
                  keyboardType="number-pad"
                  placeholder="Min ₹"
                />
                <TextInput
                  containerStyle={styles.priceInput}
                  value={maxPriceInr}
                  onChangeText={setMaxPriceInr}
                  keyboardType="number-pad"
                  placeholder="Max ₹"
                />
              </View>

              <Text style={styles.groupLabel}>Minimum Rating</Text>
              <View style={styles.wrapRow}>
                {[4, 3, 2].map((r) => (
                  <Chip
                    key={r}
                    label={`${r}★ & up`}
                    selected={minRating === r}
                    onPress={() => setMinRating(minRating === r ? undefined : r)}
                  />
                ))}
              </View>

              <Text style={styles.groupLabel}>Availability</Text>
              <View style={styles.wrapRow}>
                <Chip
                  label="In Stock Only"
                  selected={inStockOnly}
                  onPress={() => setInStockOnly((prev) => !prev)}
                />
              </View>
            </ScrollView>

            <Button label="Apply Filters" onPress={() => setFilterOpen(false)} fullWidth />
          </Card>
        </View>
      </Modal>

      {/* Sort Picker Sheet */}
      <Modal
        visible={sortOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSortOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.sortSheet}>
            <Text style={styles.sheetTitle}>Sort Products</Text>
            <View style={styles.sortList}>
              {SORT_OPTIONS.map((option) => (
                <Button
                  key={option.value}
                  label={option.label}
                  variant={sort === option.value ? "primary" : "secondary"}
                  fullWidth
                  onPress={() => {
                    setSort(option.value);
                    setSortOpen(false);
                  }}
                />
              ))}
            </View>
            <Button label="Cancel" variant="ghost" fullWidth onPress={() => setSortOpen(false)} />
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
  header: {
    backgroundColor: colors.surface,
    borderBottomWidth: borders.hairline,
    borderBottomColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  searchRow: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "flex-end",
  },
  searchInput: {
    flex: 1,
  },
  controlRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  countText: {
    ...typography.caption,
    marginLeft: "auto",
  },
  padded: {
    padding: spacing.lg,
  },
  listContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  columnWrapper: {
    gap: spacing.md,
  },
  gridCard: {
    flex: 1,
  },
  skeletonGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: spacing.lg,
    gap: spacing.md,
  },
  gridCol: {
    width: "47%",
  },
  skelGap: {
    marginTop: spacing.xs,
  },
  footerLoader: {
    paddingVertical: spacing.lg,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: "flex-end",
  },
  sheetCard: {
    maxHeight: "82%",
    gap: spacing.md,
    borderBottomWidth: 0,
  },
  sortSheet: {
    gap: spacing.md,
    borderBottomWidth: 0,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sheetTitle: {
    ...typography.title,
  },
  sheetScroll: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  groupLabel: {
    ...typography.label,
    marginTop: spacing.xs,
  },
  wrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  priceRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  priceInput: {
    flex: 1,
  },
  sortList: {
    gap: spacing.sm,
  },
});
