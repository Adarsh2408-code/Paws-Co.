import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import SettingsItem from "../components/SettingsItem";
import SettingsToggleItem from "../components/SettingsToggleItem";
import { settingsSections } from "../data/settings.data";
import type { ProfileStackParamList } from "../../../navigation/types";
import RestAuthService from "../../../services/RestAuthService";
import { useToast } from "../../shared/components";

function mapPrefsToToggleState(p: {
  darkMode: boolean;
  activityStatusVisible: boolean;
  pushNotificationsEnabled: boolean;
  emailNotificationsEnabled: boolean;
  messageNotificationsEnabled: boolean;
}): Record<string, boolean> {
  return {
    "dark-mode": p.darkMode,
    "activity-status": p.activityStatusVisible,
    "push-notifications": p.pushNotificationsEnabled,
    "email-notifications": p.emailNotificationsEnabled,
    "message-notifications": p.messageNotificationsEnabled,
  };
}

export default function SettingsCategoryScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const route = useRoute<RouteProp<ProfileStackParamList, "SettingsCategory">>();
  const { showToast } = useToast();

  const section = settingsSections.find((entry) => entry.section === route.params.section);

  const [toggleState, setToggleState] = useState<Record<string, boolean>>({
    "dark-mode": false,
    "activity-status": true,
    "push-notifications": true,
    "email-notifications": false,
    "message-notifications": true,
  });

  const [isLoading, setIsLoading] = useState(false);

  const loadServerToggles = useCallback(async () => {
    setIsLoading(true);
    try {
      if (
        route.params.section === "Appearance" ||
        route.params.section === "Notifications" ||
        route.params.section === "Privacy & Safety"
      ) {
        const prefs = await RestAuthService.getUserPreferencesMe();
        setToggleState((prev) => ({ ...prev, ...mapPrefsToToggleState(prefs) }));
      }
    } catch (error) {
      console.error("Failed to load settings", error);
    } finally {
      setIsLoading(false);
    }
  }, [route.params.section]);

  useEffect(() => {
    void loadServerToggles();
  }, [loadServerToggles]);

  const handleToggleChange = async (key: string, value: boolean) => {
    setToggleState((prev) => ({ ...prev, [key]: value }));

    const prefPatch: Record<string, boolean> = {};
    if (key === "dark-mode") prefPatch.darkMode = value;
    else if (key === "activity-status") prefPatch.activityStatusVisible = value;
    else if (key === "push-notifications") prefPatch.pushNotificationsEnabled = value;
    else if (key === "email-notifications") prefPatch.emailNotificationsEnabled = value;
    else if (key === "message-notifications") prefPatch.messageNotificationsEnabled = value;
    else return;

    try {
      await RestAuthService.patchUserPreferencesMe(prefPatch);
      showToast({ type: "success", message: "Saved" });
    } catch {
      setToggleState((prev) => ({ ...prev, [key]: !value }));
      showToast({ type: "error", message: "Failed to update preference" });
    }
  };

  if (!section) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
            <Text style={styles.back}>←</Text>
          </Pressable>
          <Text style={styles.title}>Settings</Text>
          <View style={{ width: 20 }} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>{section.section}</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {isLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="small" color="#0061A3" />
            <Text style={styles.loaderText}>Syncing settings...</Text>
          </View>
        ) : null}
        <View style={styles.card}>
          {section.items.map((item, index) => {
            const isLast = index === section.items.length - 1;
            return (
              <View key={item.id}>
                {item.kind === "toggle" && item.toggleKey ? (
                  <SettingsToggleItem
                    item={item}
                    value={!!toggleState[item.toggleKey]}
                    onValueChange={(next) => handleToggleChange(item.toggleKey!, next)}
                  />
                ) : (
                  <SettingsItem
                    item={item}
                    onPress={() => {
                      navigation.navigate("SettingsDetail", { title: item.title, itemId: item.id });
                    }}
                  />
                )}
                {!isLast ? <View style={styles.divider} /> : null}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  topBar: {
    height: 60,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, color: "#1A1C1C", fontWeight: "700" },
  title: { fontSize: 18, color: "#1A1C1C", fontWeight: "800" },
  content: { paddingTop: 12, paddingBottom: 20 },
  card: {
    marginHorizontal: 12,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(191,199,212,0.28)",
    overflow: "hidden",
  },
  divider: { height: 1, backgroundColor: "#F1F5F9", marginLeft: 60 },
  loader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    gap: 8,
  },
  loaderText: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "500",
  },
});
