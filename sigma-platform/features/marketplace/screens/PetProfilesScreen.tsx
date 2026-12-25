import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { Badge, Button, Card, Chip, EmptyState, ErrorBanner, Skeleton, TextInput } from "../../../components/ui";
import { useAuth } from "../../../navigation/AuthContext";
import {
  useCreatePetMutation,
  useDeletePetMutation,
  useMyPetsQuery,
  useUpdatePetMutation,
} from "../../../services/petProfileApi";
import { colors, spacing, typography } from "../../../theme/tokens";
import {
  getApiErrorMessage,
  PET_LIFE_STAGE_OPTIONS,
  PET_SPECIES_OPTIONS,
  SPECIES_DISPLAY_LABELS,
  type PetProfileDto,
} from "../../../types/marketplace";

export function PetProfilesScreen() {
  const { isAuthenticated } = useAuth();
  const petsQuery = useMyPetsQuery(isAuthenticated);
  const createPet = useCreatePetMutation();
  const updatePet = useUpdatePetMutation();
  const deletePet = useDeletePetMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [species, setSpecies] = useState("Dog");
  const [breed, setBreed] = useState("");
  const [lifeStage, setLifeStage] = useState<string>("Adult");
  const [weightGrams, setWeightGrams] = useState("");
  const [notes, setNotes] = useState("");

  const openCreate = () => {
    setEditingId(null);
    setName("");
    setSpecies("Dog");
    setBreed("");
    setLifeStage("Adult");
    setWeightGrams("");
    setNotes("");
    setFormOpen(true);
  };

  const openEdit = (pet: PetProfileDto) => {
    setEditingId(pet.id);
    setName(pet.name);
    setSpecies(pet.species);
    setBreed(pet.breed ?? "");
    setLifeStage(pet.lifeStage ?? "Adult");
    setWeightGrams(pet.weightGrams ? String(pet.weightGrams) : "");
    setNotes(pet.notes ?? "");
    setFormOpen(true);
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert("Name Required", "Please enter your pet's name.");
      return;
    }

    const payload = {
      name: name.trim(),
      species: species.trim().toLowerCase(),
      breed: breed.trim() || null,
      ageMonths: null,
      weightGrams: weightGrams.trim() ? Number.parseInt(weightGrams, 10) || null : null,
      lifeStage: lifeStage.trim().toLowerCase(),
      notes: notes.trim() || null,
    };

    const onSuccess = () => {
      setFormOpen(false);
      setEditingId(null);
    };
    const onError = (err: unknown) =>
      Alert.alert("Save Failed", getApiErrorMessage(err, "Could not save pet profile."));

    if (editingId !== null) {
      updatePet.mutate({ id: editingId, payload }, { onSuccess, onError });
    } else {
      createPet.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>My Pets</Text>
        <Button label={formOpen ? "Close" : "+ Add Pet"} size="sm" onPress={formOpen ? () => setFormOpen(false) : openCreate} />
      </View>

      {formOpen ? (
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>{editingId ? "Edit Pet" : "Add Pet Profile"}</Text>
          <TextInput label="Pet Name *" value={name} onChangeText={setName} placeholder="e.g. Bruno" />

          <Text style={styles.label}>Species</Text>
          <View style={styles.rowWrap}>
            {PET_SPECIES_OPTIONS.map((opt) => (
              <Chip
                key={opt}
                label={SPECIES_DISPLAY_LABELS[opt]}
                selected={species.toLowerCase() === opt.toLowerCase()}
                onPress={() => setSpecies(opt)}
              />
            ))}
          </View>

          <Text style={styles.label}>Life Stage</Text>
          <View style={styles.rowWrap}>
            {PET_LIFE_STAGE_OPTIONS.map((opt) => (
              <Chip
                key={opt}
                label={opt}
                selected={lifeStage.toLowerCase() === opt.toLowerCase()}
                onPress={() => setLifeStage(opt)}
              />
            ))}
          </View>

          <TextInput label="Breed (optional)" value={breed} onChangeText={setBreed} placeholder="Beagle" />
          <TextInput
            label="Weight (grams, optional)"
            keyboardType="number-pad"
            value={weightGrams}
            onChangeText={setWeightGrams}
            placeholder="12000"
          />
          <TextInput
            label="Dietary Notes / Tags"
            value={notes}
            onChangeText={setNotes}
            placeholder="Grain-free, chicken allergy..."
            multiline
          />
          <Button
            label="Save Pet Profile"
            loading={createPet.isPending || updatePet.isPending}
            onPress={handleSave}
            fullWidth
          />
        </Card>
      ) : null}

      {petsQuery.isLoading ? (
        <Skeleton height={110} />
      ) : petsQuery.isError ? (
        <ErrorBanner message="Could not load pet profiles." onRetry={() => void petsQuery.refetch()} />
      ) : (petsQuery.data?.length ?? 0) === 0 ? (
        <EmptyState
          title="No pets added yet"
          description="Add your pet to unlock personalized 'Shop for [Pet Name]' shelves on Home."
        />
      ) : (
        petsQuery.data!.map((pet) => (
          <Card key={pet.id} style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.bodyStrong}>{pet.name}</Text>
              <Badge label={pet.species} tone="accent" />
            </View>
            <View style={styles.rowWrap}>
              {pet.lifeStage ? <Badge label={pet.lifeStage} tone="neutral" /> : null}
              {pet.breed ? <Badge label={pet.breed} tone="neutral" /> : null}
              {pet.weightGrams ? <Badge label={`${pet.weightGrams} g`} tone="neutral" /> : null}
            </View>
            {pet.notes ? <Text style={styles.caption}>{pet.notes}</Text> : null}
            <View style={styles.rowWrap}>
              <Button label="Edit" size="sm" variant="secondary" onPress={() => openEdit(pet)} />
              <Button
                label="Delete"
                size="sm"
                variant="danger"
                onPress={() =>
                  deletePet.mutate(pet.id, {
                    onError: (err) => Alert.alert("Delete Failed", getApiErrorMessage(err, "Could not delete pet.")),
                  })
                }
              />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  card: { gap: spacing.sm },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  title: { ...typography.title },
  sectionTitle: { ...typography.heading },
  label: { ...typography.label },
  bodyStrong: { ...typography.bodyStrong },
  caption: { ...typography.caption },
});
