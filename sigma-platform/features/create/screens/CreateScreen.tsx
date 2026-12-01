import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCreateData } from "../hooks/useCreateData";
import type { CreateStackParamList } from "../types/create.navigation.types";
import type { CreateKind } from "../types/create.types";

export default function CreateScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CreateStackParamList>>();
  const { options, drafts } = useCreateData();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.headerIcon}>←</Text>
        </Pressable>
        <Text style={styles.logo}>Sigma</Text>
        <Text style={styles.next}>Next</Text>
      </View>

      <ScrollView contentContainerStyle={styles.main} showsVerticalScrollIndicator={false}>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>Create Selection</Text>
          <Text style={styles.subtitle}>Choose your medium of expression to share with your audience.</Text>
        </View>

        {options.map((option) => (
          <Pressable
            key={option.id}
            style={styles.option}
            onPress={() => {
              if (option.id === "text") {
                navigation.navigate("CreateCompose", { intent: "text" });
                return;
              }
              if (
                option.id === "post" ||
                option.id === "reel" ||
                option.id === "story" ||
                option.id === "product" ||
                option.id === "course" ||
                option.id === "service"
              ) {
                navigation.navigate("CreateCapture", { intent: option.id as CreateKind });
              }
            }}
          >
            <View style={styles.left}>
              <View style={[styles.iconBox, { backgroundColor: option.iconBg }]} />
              <View>
                <Text style={styles.optionTitle}>{option.title}</Text>
                <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
              </View>
            </View>
            <Text style={styles.arrow}>→</Text>
          </Pressable>
        ))}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Drafts</Text>
            <Text style={styles.viewAll}>View all</Text>
          </View>

          {drafts.map((draft) => (
            <View key={draft.id} style={styles.draft}>
              <View style={styles.thumb} />
              <View style={styles.draftBody}>
                <Text style={styles.draftTitle}>{draft.title}</Text>
                <Text style={styles.draftSub}>{draft.subtitle}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },
  headerIcon: { fontSize: 20, color: "#1A1C1C" },
  logo: { fontSize: 20, fontWeight: "700", color: "#1A1C1C" },
  next: { color: "#0061A3", fontWeight: "600", fontSize: 14 },
  main: { paddingHorizontal: 20, paddingTop: 32, paddingBottom: 80, gap: 32 },
  titleWrap: { alignItems: "center" },
  title: { fontSize: 28, fontWeight: "800", color: "#1A1C1C", marginBottom: 8 },
  subtitle: { fontSize: 14, color: "#666666", textAlign: "center" },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 18,
    borderRadius: 14,
    backgroundColor: "#F3F3F4",
  },
  left: { flexDirection: "row", gap: 14, alignItems: "center", flex: 1 },
  iconBox: { width: 44, height: 44, borderRadius: 10 },
  optionTitle: { fontSize: 16, fontWeight: "700", color: "#1A1C1C" },
  optionSubtitle: { marginTop: 2, fontSize: 12, color: "#666666" },
  arrow: { fontSize: 18, color: "#1A1C1C", marginLeft: 8 },
  section: { gap: 12 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#1A1C1C" },
  viewAll: { fontSize: 12, color: "#0061A3", fontWeight: "600" },
  draft: { flexDirection: "row", gap: 12, padding: 12, borderRadius: 10, backgroundColor: "#F3F3F4", alignItems: "center" },
  thumb: { width: 50, height: 50, borderRadius: 6, backgroundColor: "#DDDDDD" },
  draftBody: { flex: 1 },
  draftTitle: { fontSize: 13, fontWeight: "600", color: "#1A1C1C" },
  draftSub: { marginTop: 2, fontSize: 11, color: "#666666" },
});
