import { useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorBanner,
  ProductCard,
  Skeleton,
  TextInput,
} from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import {
  usePincodeCheckQuery,
  useProductSearchQuery,
} from "../../../services/catalogApi";
import { useMyPetsQuery } from "../../../services/petProfileApi";
import { borders, colors, formatPaise, radii, spacing, touchTarget, typography } from "../../../theme/tokens";
import {
  getCatalogItemId,
  normalizeSpeciesLabel,
  PET_SPECIES_OPTIONS,
  SPECIES_DISPLAY_LABELS,
  type CatalogProductSummary,
  type PetProfileDto,
} from "../../../types/marketplace";

type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

interface ShelfProps {
  title: string;
  eyebrow: string;
  items: CatalogProductSummary[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onViewAll: () => void;
  onSelectProduct: (item: CatalogProductSummary) => void;
}

function ProductShelf({
  title,
  eyebrow,
  items,
  loading,
  error,
  onRetry,
  onViewAll,
  onSelectProduct,
}: ShelfProps) {
  return (
    <View style={styles.shelf}>
      <View style={styles.shelfHeader}>
        <View>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Text style={styles.shelfTitle}>{title}</Text>
        </View>
        <Button label="View All" variant="ghost" size="sm" onPress={onViewAll} />
      </View>

      {error ? (
        <ErrorBanner message="Could not load products for this shelf." onRetry={onRetry} />
      ) : loading ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelfRow}>
          {[1, 2, 3].map((key) => (
            <View key={key} style={styles.shelfCardWrap}>
              <Skeleton width="100%" height={164} />
              <Skeleton width="85%" height={14} style={styles.skelGap} />
              <Skeleton width="55%" height={14} style={styles.skelGap} />
            </View>
          ))}
        </ScrollView>
      ) : items.length === 0 ? (
        <EmptyState title="No products yet" description="Check back soon for new curated essentials." />
      ) : (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={items}
          keyExtractor={(item) => String(getCatalogItemId(item) || item.slug)}
          contentContainerStyle={styles.shelfRow}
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
              onPress={() => onSelectProduct(item)}
              style={styles.shelfCardWrap}
            />
          )}
        />
      )}
    </View>
  );
}

export function HomeScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated } = useAuth();

  const [searchText, setSearchText] = useState("");
  const [pincodeModalOpen, setPincodeModalOpen] = useState(false);
  const [pincodeDraft, setPincodeDraft] = useState("");
  const [checkedPincode, setCheckedPincode] = useState("");
  const [activePetId, setActivePetId] = useState<number | null>(null);

  const petsQuery = useMyPetsQuery(isAuthenticated);
  const activePet: PetProfileDto | undefined = (petsQuery.data ?? []).find((p) => p.id === activePetId);

  const firstDietaryTag = activePet?.dietaryTagsCsv
    ?.split(",")
    .map((t) => t.trim())
    .find(Boolean);

  const petFilterParams = activePet
    ? {
        species: activePet.species,
        lifeStage: activePet.lifeStage ?? undefined,
        dietaryTag: firstDietaryTag,
      }
    : {};

  const pincodeQuery = usePincodeCheckQuery(checkedPincode, checkedPincode.length === 6);

  const topRatedQuery = useProductSearchQuery({
    ...petFilterParams,
    sort: "rating_desc",
    page: 1,
    pageSize: 8,
  });

  const newArrivalsQuery = useProductSearchQuery({
    ...petFilterParams,
    sort: "newest",
    page: 1,
    pageSize: 8,
  });

  const featuredQuery = useProductSearchQuery({
    ...petFilterParams,
    sort: "relevance",
    inStockOnly: true,
    page: 1,
    pageSize: 8,
  });

  const refreshing =
    topRatedQuery.isRefetching || newArrivalsQuery.isRefetching || featuredQuery.isRefetching;

  const handleRefresh = () => {
    void topRatedQuery.refetch();
    void newArrivalsQuery.refetch();
    void featuredQuery.refetch();
    if (isAuthenticated) {
      void petsQuery.refetch();
    }
  };

  const handleSearchSubmit = () => {
    navigation.navigate("SearchResults", {
      q: searchText.trim() || undefined,
      ...petFilterParams,
    });
  };

  const handleCheckPincode = () => {
    const cleaned = pincodeDraft.replace(/\D/g, "").slice(0, 6);
    if (cleaned.length === 6) {
      setCheckedPincode(cleaned);
    }
  };

  const openProduct = (item: CatalogProductSummary) => {
    navigation.navigate("ProductDetail", { slug: item.slug, title: item.title });
  };

  const pincodeSummary = pincodeQuery.data
    ? pincodeQuery.data.isServiceable
      ? t("home.deliveringTo", { pincode: checkedPincode, days: pincodeQuery.data.estimatedDeliveryDays })
      : t("home.pincodeUnavailable", { pincode: checkedPincode })
    : t("home.checkPincode");

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primaryInk}
          />
        }
      >
        <View style={styles.topBand}>
          <View style={styles.brandRow}>
            <View>
              <Text style={styles.eyebrow}>{t("home.eyebrow")}</Text>
              <Text style={styles.brandTitle}>{t("home.title")}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("home.checkPincode")}
              onPress={() => setPincodeModalOpen(true)}
              style={styles.pincodeChip}
            >
              <Text style={styles.pincodeChipText} numberOfLines={1}>
                {pincodeSummary}
              </Text>
            </Pressable>
          </View>

          <View style={styles.searchRow}>
            <TextInput
              containerStyle={styles.searchInputWrap}
              value={searchText}
              onChangeText={setSearchText}
              placeholder={t("home.searchPlaceholder")}
              returnKeyType="search"
              onSubmitEditing={handleSearchSubmit}
            />
            <Button label={t("common.search")} onPress={handleSearchSubmit} size="md" />
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {PET_SPECIES_OPTIONS.map((species) => (
            <Chip
              key={species}
              label={SPECIES_DISPLAY_LABELS[species]}
              selected={activePet?.species.toLowerCase() === species.toLowerCase()}
              onPress={() =>
                navigation.navigate("SearchResults", {
                  species,
                  lifeStage: activePet?.lifeStage ?? undefined,
                  dietaryTag: firstDietaryTag,
                })
              }
            />
          ))}
        </ScrollView>

        {isAuthenticated && (petsQuery.data?.length ?? 0) > 0 ? (
          <Card subtle style={styles.petToggleCard}>
            <Text style={styles.petToggleLabel}>Shop for your pet</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.petChipRow}
            >
              <Chip
                label="All Pets"
                selected={activePetId === null}
                onPress={() => setActivePetId(null)}
              />
              {petsQuery.data!.map((pet) => (
                <Chip
                  key={pet.id}
                  label={`Shop for ${pet.name}`}
                  selected={activePetId === pet.id}
                  onPress={() => setActivePetId(activePetId === pet.id ? null : pet.id)}
                />
              ))}
            </ScrollView>
            {activePet ? (
              <View style={styles.activePetMeta}>
                <Badge label={activePet.species} tone="accent" />
                {activePet.lifeStage ? <Badge label={activePet.lifeStage} tone="neutral" /> : null}
                {firstDietaryTag ? <Badge label={firstDietaryTag} tone="success" /> : null}
              </View>
            ) : null}
          </Card>
        ) : null}

        <ProductShelf
          eyebrow={t("home.curatedPick")}
          title={t("home.topRated")}
          items={topRatedQuery.data?.items ?? []}
          loading={topRatedQuery.isLoading}
          error={topRatedQuery.isError}
          onRetry={() => void topRatedQuery.refetch()}
          onViewAll={() =>
            navigation.navigate("SearchResults", { ...petFilterParams, sort: "rating_desc" })
          }
          onSelectProduct={openProduct}
        />

        <ProductShelf
          eyebrow={t("home.justIn")}
          title={t("home.newArrivals")}
          items={newArrivalsQuery.data?.items ?? []}
          loading={newArrivalsQuery.isLoading}
          error={newArrivalsQuery.isError}
          onRetry={() => void newArrivalsQuery.refetch()}
          onViewAll={() =>
            navigation.navigate("SearchResults", { ...petFilterParams, sort: "newest" })
          }
          onSelectProduct={openProduct}
        />

        <ProductShelf
          eyebrow={t("home.inStockNow")}
          title={t("home.featuredEssentials")}
          items={featuredQuery.data?.items ?? []}
          loading={featuredQuery.isLoading}
          error={featuredQuery.isError}
          onRetry={() => void featuredQuery.refetch()}
          onViewAll={() =>
            navigation.navigate("SearchResults", { ...petFilterParams, sort: "relevance" })
          }
          onSelectProduct={openProduct}
        />
      </ScrollView>

      <Modal
        visible={pincodeModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPincodeModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.eyebrow}>Delivery Check</Text>
            <Text style={styles.shelfTitle}>Enter 6-digit Pincode</Text>
            <TextInput
              label="Indian Pincode"
              value={pincodeDraft}
              onChangeText={(text) => setPincodeDraft(text.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="e.g. 400001"
            />
            {pincodeQuery.isFetching ? (
              <Text style={styles.captionText}>Checking serviceability...</Text>
            ) : pincodeQuery.isError ? (
              <ErrorBanner message="Unable to check this pincode right now." onRetry={handleCheckPincode} />
            ) : pincodeQuery.data ? (
              <Card subtle style={styles.pincodeResultCard}>
                <Badge
                  label={pincodeQuery.data.isServiceable ? "Serviceable" : "Not Serviceable"}
                  tone={pincodeQuery.data.isServiceable ? "success" : "error"}
                />
                {pincodeQuery.data.isServiceable ? (
                  <Text style={styles.bodyText}>
                    Est. delivery in {pincodeQuery.data.estimatedDeliveryDays} day(s) via{" "}
                    {pincodeQuery.data.courierName} · Shipping{" "}
                    {formatPaise(pincodeQuery.data.estimatedShippingPaise)} ·{" "}
                    {pincodeQuery.data.codAvailable ? "COD available" : "Prepaid only"}
                  </Text>
                ) : null}
              </Card>
            ) : null}

            <View style={styles.modalActions}>
              <Button label="Check" onPress={handleCheckPincode} style={styles.modalBtn} />
              <Button
                label="Close"
                variant="secondary"
                onPress={() => setPincodeModalOpen(false)}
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
  content: {
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  topBand: {
    backgroundColor: colors.surface,
    borderBottomWidth: borders.hairline,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  brandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  eyebrow: {
    ...typography.eyebrow,
  },
  brandTitle: {
    ...typography.title,
  },
  pincodeChip: {
    minHeight: touchTarget.minHeight,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    borderRadius: radii.sm,
    backgroundColor: colors.subtle,
    maxWidth: 185,
  },
  pincodeChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primaryInk,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
  },
  searchInputWrap: {
    flex: 1,
  },
  chipRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  petToggleCard: {
    marginHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  petToggleLabel: {
    ...typography.label,
  },
  petChipRow: {
    gap: spacing.sm,
  },
  activePetMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  shelf: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  shelfHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  shelfTitle: {
    ...typography.title,
  },
  shelfRow: {
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  shelfCardWrap: {
    width: 172,
  },
  skelGap: {
    marginTop: spacing.xs,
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
  pincodeResultCard: {
    gap: spacing.sm,
  },
  modalActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  modalBtn: {
    flex: 1,
  },
  captionText: {
    ...typography.caption,
  },
  bodyText: {
    ...typography.body,
  },
});
