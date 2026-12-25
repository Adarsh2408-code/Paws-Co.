import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Chip, EmptyState, ErrorBanner, Skeleton, TextInput } from '../../../components/ui';
import { petProfileApi, petProfileKeys, useCreatePetProfile, usePetProfiles } from '../../../services/petProfileApi';
import { colors, spacing, typography } from '../../../theme/tokens';
import type { BreedSize, LifeStage, Species } from '../../../types/marketplace';

const SPECIES_OPTIONS: Species[] = ['Dog', 'Cat', 'Bird', 'Fish', 'SmallPet'];
const BREED_SIZES: BreedSize[] = ['Small', 'Medium', 'Large', 'Giant', 'AllSizes'];
const LIFE_STAGES: LifeStage[] = ['Puppy', 'Kitten', 'Adult', 'Senior', 'AllStages'];

export interface PetProfilesScreenProps {
  onBack: () => void;
}

export function PetProfilesScreen({ onBack }: PetProfilesScreenProps) {
  const queryClient = useQueryClient();
  const petsQuery = usePetProfiles(true);
  const createPet = useCreatePetProfile();

  const deletePet = useMutation({
    mutationFn: (id: string) => petProfileApi.deletePet(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: petProfileKeys.all }),
  });

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [species, setSpecies] = useState<Species>('Dog');
  const [breedSize, setBreedSize] = useState<BreedSize>('Medium');
  const [lifeStage, setLifeStage] = useState<LifeStage>('Adult');
  const [dietaryTagsInput, setDietaryTagsInput] = useState('');

  const pets = petsQuery.data ?? [];

  const handleSave = () => {
    if (!name.trim()) return;
    const dietaryTags = dietaryTagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    createPet.mutate(
      {
        name: name.trim(),
        species,
        breedSize,
        lifeStage,
        dietaryTags,
        isDefault: pets.length === 0,
      },
      {
        onSuccess: () => {
          setShowForm(false);
          setName('');
          setDietaryTagsInput('');
        },
      },
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topBar}>
        <Button title="Back" variant="ghost" size="sm" onPress={onBack} />
        <Text style={styles.headerTitle}>My Pets</Text>
        <Button
          title={showForm ? 'Close' : 'Add'}
          variant="ghost"
          size="sm"
          onPress={() => setShowForm((prev) => !prev)}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {showForm ? (
          <Card style={styles.formCard}>
            <Text style={styles.sectionTitle}>Add pet profile</Text>
            <TextInput label="Pet name" value={name} onChangeText={setName} />

            <Text style={styles.label}>Species</Text>
            <View style={styles.chipWrap}>
              {SPECIES_OPTIONS.map((item) => (
                <Chip
                  key={item}
                  label={item === 'SmallPet' ? 'Small Pet' : item}
                  selected={species === item}
                  onPress={() => setSpecies(item)}
                />
              ))}
            </View>

            <Text style={styles.label}>Breed size</Text>
            <View style={styles.chipWrap}>
              {BREED_SIZES.map((item) => (
                <Chip
                  key={item}
                  label={item === 'AllSizes' ? 'All sizes' : item}
                  selected={breedSize === item}
                  onPress={() => setBreedSize(item)}
                />
              ))}
            </View>

            <Text style={styles.label}>Life stage</Text>
            <View style={styles.chipWrap}>
              {LIFE_STAGES.map((item) => (
                <Chip
                  key={item}
                  label={item === 'AllStages' ? 'All stages' : item}
                  selected={lifeStage === item}
                  onPress={() => setLifeStage(item)}
                />
              ))}
            </View>

            <TextInput
              label="Dietary tags (comma-separated)"
              placeholder="e.g. Grain-free, High-protein"
              value={dietaryTagsInput}
              onChangeText={setDietaryTagsInput}
            />

            <Button
              title="Save pet profile"
              loading={createPet.isPending}
              disabled={!name.trim()}
              onPress={handleSave}
            />
          </Card>
        ) : null}

        {petsQuery.isLoading ? (
          <Skeleton height={100} />
        ) : petsQuery.isError ? (
          <ErrorBanner message="Could not load pet profiles." onRetry={() => petsQuery.refetch()} />
        ) : pets.length === 0 ? (
          <EmptyState
            title="No pets added yet"
            message="Add your pet to unlock the personalized Shop for [Pet Name] toggle on Home."
          />
        ) : (
          pets.map((pet) => (
            <Card key={pet.id} style={styles.petCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>{pet.name}</Text>
                {pet.isDefault ? <Badge label="Primary" tone="accent" /> : null}
              </View>
              <Text style={styles.muted}>
                {pet.species} · {pet.lifeStage ?? 'AllStages'} · {pet.breedSize ?? 'AllSizes'}
              </Text>
              {pet.dietaryTags && pet.dietaryTags.length > 0 ? (
                <View style={styles.chipWrap}>
                  {pet.dietaryTags.map((tag) => (
                    <Badge key={tag} label={tag} tone="neutral" />
                  ))}
                </View>
              ) : null}
              <Button
                title="Remove"
                variant="ghost"
                size="sm"
                onPress={() => deletePet.mutate(pet.id)}
              />
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: { ...typography.heading },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  formCard: { gap: spacing.sm },
  petCard: { gap: spacing.xs },
  sectionTitle: { ...typography.subheading },
  label: { ...typography.caption, color: colors.primary },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  muted: { ...typography.caption },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
