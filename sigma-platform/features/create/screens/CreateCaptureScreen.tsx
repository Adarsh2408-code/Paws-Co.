import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { pickCreateMedia } from "../hooks/useCreateMediaPicker";
import type { CreateStackParamList } from "../types/create.navigation.types";
import { captureSubtitle, captureTitle } from "../utils/createIntentMeta";

export default function CreateCaptureScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<CreateStackParamList>>();
  const route = useRoute<RouteProp<CreateStackParamList, "CreateCapture">>();
  const { intent, courseListingId } = route.params;

  const onPick = async (source: "camera" | "library") => {
    try {
      const media = await pickCreateMedia(intent, source);
      if (!media) return; // user canceled
      navigation.navigate("CreateCompose", { intent, media, courseListingId });
    } catch (err) {
      if (err instanceof Error && err.message === "permission-denied") {
        Alert.alert(
          "Permission needed",
          source === "camera"
            ? "Camera access is required to capture media."
            : "Photos/Videos permission is required to pick media.",
        );
        return;
      }
      if (err instanceof Error && err.message === "unsupported-ratio") {
        Alert.alert("Unsupported ratio", "Posts support only 1:1, 3:4, or 9:16 media.");
        return;
      }
      Alert.alert("Media selection failed", "Could not open media picker. Please try again.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <Text style={styles.icon}>←</Text>
        </Pressable>
        <Text style={styles.title}>{captureTitle(intent)}</Text>
        <View style={{ width: 28 }} />
      </View>
      <View style={styles.main}>
        <Text style={styles.subtitle}>{captureSubtitle(intent)}</Text>
        <Pressable style={styles.card} onPress={() => void onPick("camera")}>
          <Text style={styles.cardTitle}>Camera</Text>
          <Text style={styles.cardSub}>Capture photo or video</Text>
        </Pressable>
        <Pressable style={styles.card} onPress={() => void onPick("library")}>
          <Text style={styles.cardTitle}>Media library</Text>
          <Text style={styles.cardSub}>Choose existing</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    height: 56,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  icon: { fontSize: 22, color: "#0F172A", fontWeight: "600" },
  title: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  main: { padding: 20, gap: 14, flex: 1 },
  subtitle: { fontSize: 14, color: "#64748B", lineHeight: 20, marginBottom: 4 },
  card: { padding: 20, borderRadius: 16, backgroundColor: "#F1F5F9", gap: 6, borderWidth: 1, borderColor: "#E2E8F0" },
  cardTitle: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  cardSub: { fontSize: 13, color: "#64748B", fontWeight: "500" },
});
