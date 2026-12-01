import { Pressable, StyleSheet, Text, View } from "react-native";
import { profileInterests } from "../data/profileSetup.data";

type Props = {
  interests: string[];
  onToggle: (name: string) => void;
};

export default function ProfileStepThree({ interests, onToggle }: Props) {
  return (
    <>
      <View style={styles.progressBars}>
        <View style={styles.progressOff} />
        <View style={styles.progressOn} />
      </View>

      <View style={styles.header}>
        <Text style={styles.title}>What are you into?</Text>
        <Text style={styles.subtitle}>Select at least 3 categories to personalize your feed.</Text>
      </View>

      <View style={styles.grid}>
        {profileInterests.map((item) => {
          const selected = interests.includes(item.name);
          return (
            <Pressable key={item.id} style={[styles.card, selected ? styles.cardSelected : null]} onPress={() => onToggle(item.name)}>
              <View style={styles.cardTop}>
                <Text style={styles.cardIcon}>{item.icon}</Text>
                {selected ? <Text style={styles.check}>✓</Text> : null}
              </View>
              <Text style={[styles.cardLabel, selected ? styles.cardLabelSelected : null]}>{item.name}</Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  progressBars: { flexDirection: "row", gap: 8, marginBottom: 24 },
  progressOff: { width: 32, height: 6, borderRadius: 99, backgroundColor: "#E8E8E8" },
  progressOn: { width: 44, height: 6, borderRadius: 99, backgroundColor: "#0061A3" },
  header: { marginBottom: 24 },
  title: { fontSize: 36, lineHeight: 40, fontWeight: "800", color: "#1A1C1C", marginBottom: 8 },
  subtitle: { fontSize: 15, color: "#3F4752" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  card: { width: "31.7%", aspectRatio: 1, borderRadius: 12, backgroundColor: "#F3F3F4", padding: 12, justifyContent: "space-between" },
  cardSelected: { borderWidth: 2, borderColor: "#0061A3", backgroundColor: "rgba(0,97,163,0.06)" },
  cardTop: { flexDirection: "row", justifyContent: "space-between" },
  cardIcon: { fontSize: 24 },
  check: { color: "#0061A3", fontSize: 16, fontWeight: "800" },
  cardLabel: { color: "#3F4752", fontSize: 12, fontWeight: "700" },
  cardLabelSelected: { color: "#1A1C1C" },
});
