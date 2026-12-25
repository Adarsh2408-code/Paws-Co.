import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Card,
  Chip,
  EmptyState,
  ErrorBanner,
  Skeleton,
} from '../../../components/ui';
import { useCategories } from '../../../services/catalogApi';
import { colors, radii, spacing, touchTarget, typography } from '../../../theme/tokens';
import type { CategoryDto, Species } from '../../../types/marketplace';

const SPECIES_TABS: Species[] = ['Dog', 'Cat', 'Bird', 'Fish', 'SmallPet'];

export interface CategoriesScreenProps {
  onSelectCategory: (params: { categoryId: string; categoryName: string; species: Species }) => void;
}

export function CategoriesScreen({ onSelectCategory }: CategoriesScreenProps) {
  const [selectedSpecies, setSelectedSpecies] = useState<Species>('Dog');
  const categoriesQuery = useCategories(selectedSpecies);
  const categories = categoriesQuery.data ?? [];

  const renderCategory = ({ item }: { item: CategoryDto }) => (
    <Card style={styles.categoryCard}>
      <Pressable
        onPress={() =>
          onSelectCategory({
            categoryId: item.id,
            categoryName: item.name,
            species: item.species,
          })
        }
        accessibilityRole="button"
        style={styles.categoryHeader}
      >
        <View style={styles.categoryMeta}>
          <Text style={styles.categoryName}>{item.name}</Text>
          <Text style={styles.categoryCount}>{item.productCount} products</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      {item.children && item.children.length > 0 ? (
        <View style={styles.childrenGrid}>
          {item.children.map((child) => (
            <Pressable
              key={child.id}
              onPress={() =>
                onSelectCategory({
                  categoryId: child.id,
                  categoryName: child.name,
                  species: child.species,
                })
              }
              accessibilityRole="button"
              style={({ pressed }) => [styles.childTile, pressed && styles.childTilePressed]}
            >
              <Text style={styles.childName} numberOfLines={2}>
                {child.name}
              </Text>
              <Text style={styles.childCount}>{child.productCount}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Card>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Categories</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.speciesTabs}
        >
          {SPECIES_TABS.map((species) => (
            <Chip
              key={species}
              label={species === 'SmallPet' ? 'Small Pet' : species}
              selected={selectedSpecies === species}
              onPress={() => setSelectedSpecies(species)}
            />
          ))}
        </ScrollView>
      </View>

      {categoriesQuery.isLoading ? (
        <View style={styles.loadingList}>
          {[0, 1, 2].map((idx) => (
            <Skeleton key={idx} height={96} />
          ))}
        </View>
      ) : categoriesQuery.isError ? (
        <View style={styles.padded}>
          <ErrorBanner
            message="Could not load categories."
            onRetry={() => categoriesQuery.refetch()}
          />
        </View>
      ) : categories.length === 0 ? (
        <View style={styles.padded}>
          <EmptyState
            title="No categories found"
            message={`No categories are available for ${selectedSpecies === 'SmallPet' ? 'Small Pet' : selectedSpecies} yet.`}
          />
        </View>
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={renderCategory}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.canvas,
  },
  title: {
    ...typography.title,
  },
  speciesTabs: {
    gap: spacing.sm,
  },
  padded: {
    padding: spacing.lg,
  },
  loadingList: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  listContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  categoryCard: {
    gap: spacing.md,
  },
  categoryHeader: {
    minHeight: touchTarget.minHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  categoryMeta: {
    flex: 1,
    gap: 2,
  },
  categoryName: {
    ...typography.heading,
  },
  categoryCount: {
    ...typography.caption,
  },
  chevron: {
    fontSize: 24,
    color: colors.mutedInk,
    lineHeight: 24,
  },
  childrenGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  childTile: {
    minHeight: touchTarget.minHeight,
    width: '48%',
    backgroundColor: colors.subtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    padding: spacing.sm,
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  childTilePressed: {
    backgroundColor: colors.canvas,
  },
  childName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  childCount: {
    fontSize: 11,
    color: colors.mutedInk,
  },
});
