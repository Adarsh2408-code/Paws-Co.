import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { LearningStackParamList } from "../../../navigation/types";
import { learningPlans } from "../data/learning.data";

export default function LearningPlansScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LearningStackParamList>>();
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()}><Text style={styles.back}>←</Text></Pressable>
        <Text style={styles.title}>Learning Plans</Text>
        <View style={{ width: 20 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {learningPlans.map((plan) => (
          <View key={plan.id} style={styles.card}>
            <Text style={styles.cardTitle}>{plan.name}</Text>
            <Text style={styles.price}>{plan.price}</Text>
            <Text style={styles.copy}>{plan.benefits}</Text>
            <Pressable style={styles.btn}>
              <Text style={styles.btnText}>{plan.name === "General" ? "Current Plan" : "Choose Plan"}</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  topBar: { height: 56, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "#E2E8F0", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { fontSize: 22, fontWeight: "700", color: "#1A1C1C" },
  title: { fontSize: 16, fontWeight: "800", color: "#1A1C1C" },
  content: { padding: 14, gap: 10 },
  card: { borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", padding: 12, gap: 7 },
  cardTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  price: { fontSize: 18, fontWeight: "800", color: "#1D4ED8" },
  copy: { fontSize: 12, color: "#475569" },
  btn: { alignSelf: "flex-start", backgroundColor: "#0F172A", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  btnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
});
