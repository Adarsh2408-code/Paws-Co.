import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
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
  ProductCard,
  Skeleton,
  TextInput,
} from '../../../components/ui';
import {
  useFeaturedProducts,
  useNewArrivals,
  usePincodeCheck,
  useTopRatedProducts,
} from '../../../services/catalogApi';
import { usePetProfiles } from '../../../services/petProfileApi';
import { useAuth } from '../../../navigation/AuthContext';
import { colors, spacing, typography } from '../../../theme/tokens';
import type { ProductSummaryDto, Species } from '../../../types/marketplace';

const SPECIES_OPTIONS: Species[] = ['Dog', 'Cat', 'Bird', 'Fish', 'SmallPet'];

export interface HomeScreenProps {
  onOpenSearch: (params?: { query?: string; species?: Species }) => void;
  onOpenProduct?: (product: ProductSummaryDto) => void;
}

function ProductRowSkeleton() {
  return (
    <View style={styles.skeletonRow}>
      {[0, 1].map((idx) => (
        <View key={idx} style={styles.skeletonCard}>
          <Skeleton height={150} />
          <Skeleton height={14} width="85%" />
          <Skeleton height={14} width="50%" />
        </View>
      ))}
    </View>
  );
}

interface ProductSectionProps {
  title: string;
  items: ProductSummaryDto[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onPressProduct: (product: ProductSummaryDto) => void;
  onSeeAll: () => void;
}

function ProductSection({
  title,
  items,
  isLoading,
  isError,
  onRetry,
  onPressProduct,
  onSeeAll,
}: ProductSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Button title="See all" variant="ghost" size="sm" onPress={onSeeAll} />
      </View>

      {isLoading ? (
        <ProductRowSkeleton />
      ) : isError ? (
        <ErrorBanner message={`Unable to load ${title.toLowerCase()}.`} onRetry={onRetry} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No products yet"
          message={`Nothing found in ${title.toLowerCase()} for this filter.`}
        />
      ) : (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.horizontalList}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={onPressProduct}
              style={styles.horizontalCard}
            />
          )}
        />
      )}
    </View>
  );
}

export function HomeScreen({ onOpenSearch, onOpenProduct }: HomeScreenProps) {
  const { isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<Species | undefined>(undefined);
  const [pincodeInput, setPincodeInput] = useState('');
  const [submittedPincode, setSubmittedPincode] = useState('');
  const [shopForPetEnabled, setShopForPetEnabled] = useState(false);

  const petsQuery = usePetProfiles(isAuthenticated);
  const primaryPet = useMemo(() => {
    const pets = petsQuery.data ?? [];
    return pets.find((p) => p.isDefault) ?? pets[0] ?? null;
  }, [petsQuery.data]);

  const effectiveSpecies: Species | undefined =
    shopForPetEnabled && primaryPet ? primaryPet.species : selectedSpecies;

  const pincodeQuery = usePincodeCheck(submittedPincode, Boolean(submittedPincode));
  const topRatedQuery = useTopRatedProducts(effectiveSpecies);
  const newArrivalsQuery = useNewArrivals(effectiveSpecies);
  const featuredQuery = useFeaturedProducts(effectiveSpecies);

  const isRefreshing =
    topRatedQuery.isRefetching ||
    newArrivalsQuery.isRefetching ||
    featuredQuery.isRefetching;

  const handleRefresh = useCallback(() => {
    topRatedQuery.refetch();
    newArrivalsQuery.refetch();
    featuredQuery.refetch();
    if (isAuthenticated) {
      petsQuery.refetch();
    }
  }, [featuredQuery, isAuthenticated, newArrivalsQuery, petsQuery, topRatedQuery]);

  const handleCheckPincode = () => {
    const trimmed = pincodeInput.trim();
    if (/^\d{6}$/.test(trimmed)) {
      setSubmittedPincode(trimmed);
    }
  };

  const handleProductPress = useCallback(
    (product: ProductSummaryDto) => {
      if (onOpenProduct) {
        onOpenProduct(product);
      } else {
        onOpenSearch({ query: product.title, species: product.species });
      }
    },
    [onOpenProduct, onOpenSearch],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.brandHeader}>
          <Text style={styles.brandTitle}>Paws-Co.</Text>
          <Text style={styles.brandSubtitle}>Thoughtful essentials for every companion</Text>
        </View>

        <Card style={styles.pincodeCard}>
          <Text style={styles.pincodeLabel}>Delivery availability</Text>
          <View style={styles.pincodeRow}>
            <TextInput
              placeholder="Enter 6-digit pincode"
              keyboardType="number-pad"
              maxLength={6}
              value={pincodeInput}
              onChangeText={setPincodeInput}
              containerStyle={styles.pincodeInput}
              onSubmitEditing={handleCheckPincode}
              returnKeyType="done"
            />
            <Button
              title="Check"
              variant="secondary"
              size="sm"
              loading={pincodeQuery.isFetching}
              onPress={handleCheckPincode}
              disabled={pincodeInput.trim().length !== 6}
            />
          </View>
          {pincodeQuery.data ? (
            <View style={styles.pincodeStatusRow}>
              <Badge
                label={pincodeQuery.data.serviceable ? 'Serviceable' : 'Not serviceable'}
                tone={pincodeQuery.data.serviceable ? 'success' : 'error'}
              />
              <Text style={styles.pincodeMessage}>{pincodeQuery.data.message}</Text>
            </View>
          ) : null}
          {pincodeQuery.isError ? (
            <ErrorBanner message="Could not check delivery for this pincode." onRetry={handleCheckPincode} />
          ) : null}
        </Card>

        <TextInput
          placeholder="Search food, toys, treats, grooming..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
          onSubmitEditing={() =>
            onOpenSearch({
              query: searchQuery.trim() || undefined,
              species: effectiveSpecies,
            })
          }
          rightSlot={
            <Button
              title="Search"
              size="sm"
              onPress={() =>
                onOpenSearch({
                  query: searchQuery.trim() || undefined,
                  species: effectiveSpecies,
                })
              }
            />
          }
        />

        {primaryPet ? (
          <Card style={styles.petToggleCard}>
            <View style={styles.petToggleRow}>
              <View style={styles.petToggleText}>
                <Text style={styles.petToggleTitle}>Shop for {primaryPet.name}</Text>
                <Text style={styles.petToggleSubtitle}>
                  Tailor catalog to {primaryPet.species}
                  {primaryPet.breed ? ` · ${primaryPet.breed}` : ''}
                </Text>
              </View>
              <Chip
                label={shopForPetEnabled ? 'On' : 'Off'}
                selected={shopForPetEnabled}
                onPress={() => setShopForPetEnabled((prev) => !prev)}
              />
            </View>
          </Card>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.speciesRow}
        >
          <Chip
            label="All"
            selected={!selectedSpecies && !shopForPetEnabled}
            onPress={() => {
              setShopForPetEnabled(false);
              setSelectedSpecies(undefined);
            }}
          />
          {SPECIES_OPTIONS.map((species) => (
            <Chip
              key={species}
              label={species === 'SmallPet' ? 'Small Pet' : species}
              selected={effectiveSpecies === species}
              onPress={() => {
                setShopForPetEnabled(false);
                setSelectedSpecies(species);
              }}
            />
          ))}
        </ScrollView>

        <ProductSection
          title="Top Rated"
          items={topRatedQuery.data ?? []}
          isLoading={topRatedQuery.isLoading}
          isError={topRatedQuery.isError}
          onRetry={() => topRatedQuery.refetch()}
          onPressProduct={handleProductPress}
          onSeeAll={() => onOpenSearch({ species: effectiveSpecies })}
        />

        <ProductSection
          title="New Arrivals"
          items={newArrivalsQuery.data ?? []}
          isLoading={newArrivalsQuery.isLoading}
          isError={newArrivalsQuery.isError}
          onRetry={() => newArrivalsQuery.refetch()}
          onPressProduct={handleProductPress}
          onSeeAll={() => onOpenSearch({ species: effectiveSpecies })}
        />

        <ProductSection
          title="Featured"
          items={featuredQuery.data ?? []}
          isLoading={featuredQuery.isLoading}
          isError={featuredQuery.isError}
          onRetry={() => featuredQuery.refetch()}
          onPressProduct={handleProductPress}
          onSeeAll={() => onOpenSearch({ species: effectiveSpecies })}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  brandHeader: {
    gap: 2,
  },
  brandTitle: {
    ...typography.title,
  },
  brandSubtitle: {
    ...typography.bodyMuted,
  },
  pincodeCard: {
    gap: spacing.sm,
  },
  pincodeLabel: {
    ...typography.caption,
    color: colors.primary,
  },
  pincodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pincodeInput: {
    flex: 1,
  },
  pincodeStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  pincodeMessage: {
    ...typography.caption,
    flex: 1,
  },
  petToggleCard: {
    padding: spacing.md,
  },
  petToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  petToggleText: {
    flex: 1,
    gap: 2,
  },
  petToggleTitle: {
    ...typography.subheading,
  },
  petToggleSubtitle: {
    ...typography.caption,
  },
  speciesRow: {
    gap: spacing.sm,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.heading,
  },
  horizontalList: {
    gap: spacing.md,
  },
  horizontalCard: {
    width: 176,
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  skeletonCard: {
    width: 176,
    gap: spacing.xs,
  },
});
