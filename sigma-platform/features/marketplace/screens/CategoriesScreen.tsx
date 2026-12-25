import { useState } from "react";
import {
  Pressable,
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
  Skeleton,
  TextInput,
} from "../../../components/ui";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { useCategoriesQuery } from "../../../services/catalogApi";
import { borders, colors, radii, spacing, touchTarget, typography } from "../../../theme/tokens";
import {
  PET_SPECIES_OPTIONS,
  SPECIES_DISPLAY_LABELS,
  type CategoryTreeDto,
  type PetSpecies,
} from "../../../types/marketplace";

type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

export function CategoriesScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const [selectedSpecies, setSelectedSpecies] = useState<PetSpecies>("Dog");
  const [keyword, setKeyword] = useState("");

  const categoriesQuery = useCategoriesQuery(selectedSpecies);
  const categories = categoriesQuery.data ?? [];

  const handleOpenCategory = (category: CategoryTreeDto) => {
    navigation.navigate("SearchResults", {
      species: selectedSpecies,
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
    });
  };

  const handleKeywordSearch = () => {
    navigation.navigate("SearchResults", {
      q: keyword.trim() || undefined,
      species: selectedSpecies,
    });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.searchRow}>
          <TextInput
            containerStyle={styles.searchWrap}
            value={keyword}
            onChangeText={setKeyword}
            placeholder={t("categories.searchPlaceholder", { species: SPECIES_DISPLAY_LABELS[selectedSpecies] })}
            returnKeyType="search"
            onSubmitEditing={handleKeywordSearch}
          />
          <Button label={t("categories.go")} onPress={handleKeywordSearch} />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.speciesTabs}
        >
          {PET_SPECIES_OPTIONS.map((species) => (
            <Chip
              key={species}
              label={SPECIES_DISPLAY_LABELS[species]}
              selected={selectedSpecies === species}
              onPress={() => setSelectedSpecies(species)}
            />
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {categoriesQuery.isLoading ? (
          <View style={styles.skeletonList}>
            {[1, 2, 3].map((k) => (
              <Skeleton key={k} height={110} />
            ))}
          </View>
        ) : categoriesQuery.isError ? (
          <ErrorBanner
            message="Could not load categories for this species."
            onRetry={() => void categoriesQuery.refetch()}
          />
        ) : categories.length === 0 ? (
          <EmptyState
            title="No categories found"
            description="Browse all products for this species instead."
            actionLabel={`Browse ${SPECIES_DISPLAY_LABELS[selectedSpecies]}`}
            onAction={() => navigation.navigate("SearchResults", { species: selectedSpecies })}
          />
        ) : (
          categories.map((root) => (
            <Card key={root.id} style={styles.groupCard}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open ${root.name}`}
                onPress={() => handleOpenCategory(root)}
                style={styles.groupHeader}
              >
                <View style={styles.groupTitleWrap}>
                  <Text style={styles.groupTitle}>{root.name}</Text>
                  {root.description ? (
                    <Text style={styles.caption} numberOfLines={2}>
                      {root.description}
                    </Text>
                  ) : null}
                </View>
                <Badge
                  label={root.returnWindowDays > 0 ? `${root.returnWindowDays}d return` : "Non-returnable"}
                  tone={root.returnWindowDays > 0 ? "neutral" : "warning"}
                />
              </Pressable>

              {root.children && root.children.length > 0 ? (
                <View style={styles.tilesGrid}>
                  {root.children.map((child) => (
                    <Pressable
                      key={child.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Browse ${child.name}`}
                      onPress={() => handleOpenCategory(child)}
                      style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}
                    >
                      <Text style={styles.tileTitle} numberOfLines={2}>
                        {child.name}
                      </Text>
                      <Text style={styles.tileMeta}>
                        {child.returnWindowDays > 0 ? `${child.returnWindowDays}d return` : "Final sale"}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </Card>
          ))
        )}
      </ScrollView>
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
  searchWrap: {
    flex: 1,
  },
  speciesTabs: {
    gap: spacing.sm,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  skeletonList: {
    gap: spacing.md,
  },
  groupCard: {
    gap: spacing.md,
  },
  groupHeader: {
    minHeight: touchTarget.minHeight,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  groupTitleWrap: {
    flex: 1,
    gap: 2,
  },
  groupTitle: {
    ...typography.heading,
  },
  caption: {
    ...typography.caption,
  },
  tilesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  tile: {
    minHeight: touchTarget.minHeight,
    width: "48%",
    backgroundColor: colors.subtle,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    borderRadius: radii.sm,
    padding: spacing.md,
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  tilePressed: {
    opacity: 0.85,
  },
  tileTitle: {
    ...typography.bodyStrong,
  },
  tileMeta: {
    ...typography.caption,
  },
});
