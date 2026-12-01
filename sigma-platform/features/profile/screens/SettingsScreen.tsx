import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import SettingsIcon from "../components/SettingsIcon";
import { useToast } from "../../shared/components";
import type { ProfileStackParamList } from "../../../navigation/types";
import { useAuth } from "../../../navigation/AuthContext";

type HubItem = {
  id: string;
  icon: Parameters<typeof SettingsIcon>[0]["name"];
  title: string;
  subtitle?: string;
  section: string;
  value?: string;
  dot?: boolean;
};

const hubGroups: Array<{ label: string; items: HubItem[] }> = [
  {
    label: "App Preferences",
    items: [{ id: "appearance", icon: "sliders", title: "Appearance", subtitle: "Light mode and theme options", section: "Appearance" }],
  },
  {
    label: "Account",
    items: [
      {
        id: "account-centre",
        icon: "user",
        title: "Account & Profile",
        subtitle: "Personal info, username, profile type",
        section: "Account",
      },
    ],
  },
  {
    label: "Experience",
    items: [
      { id: "notifications", icon: "bell", title: "Notifications", subtitle: "Push, email and messages", section: "Notifications" },
      { id: "learning", icon: "graduation", title: "Learning", subtitle: "Courses, progress and downloads", section: "Learning" },
      { id: "business", icon: "briefcase", title: "Business / Creator Tools", subtitle: "Products, analytics and monetization", section: "Business / Creator Tools" },
    ],
  },
  {
    label: "Privacy & Security",
    items: [
      { id: "privacy", icon: "lock", title: "Privacy & Safety", subtitle: "Visibility, blocked users, permissions", section: "Privacy & Safety" },
      { id: "security", icon: "shield", title: "Security", subtitle: "Password, 2FA and login activity", section: "Security" },
    ],
  },
  {
    label: "Commerce & Support",
    items: [
      { id: "payments", icon: "card", title: "Commerce & Payments", subtitle: "Payments, invoices, orders and payouts", section: "Commerce & Payments" },
      { id: "support", icon: "support", title: "Support & Legal", subtitle: "Help center, policies and support", section: "Support & Legal" },
      { id: "logout", icon: "power", title: "Logout", section: "Logout" },
    ],
  },
];

export default function SettingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const { showToast } = useToast();
  const { signOut } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.searchWrap}>
          <TextInput placeholder="Search" placeholderTextColor="#9CA3AF" style={styles.searchInput} />
        </View>

        {hubGroups.map((group) => (
          <View key={group.label} style={styles.groupWrap}>
            <Text style={styles.groupLabel}>{group.label}</Text>
            <View style={styles.card}>
              {group.items.map((item, index) => {
                const isLast = index === group.items.length - 1;
                return (
                  <View key={item.id}>
                    <Pressable
                      style={styles.row}
                      onPress={() => {
                        if (item.section === "Logout") {
                          const confirmMsg = "Are you sure you want to logout?";
                          const handleLogout = async () => {
                            await signOut();
                            showToast({ type: "success", message: "Logged out." });
                          };

                          if (Platform.OS === 'web') {
                            if (window.confirm(confirmMsg)) {
                              handleLogout();
                            }
                          } else {
                            Alert.alert("Confirm Logout", confirmMsg, [
                              { text: "Cancel", style: "cancel" },
                              { text: "Logout", style: "destructive", onPress: handleLogout },
                            ]);
                          }
                          return;
                        }
                        navigation.navigate("SettingsCategory", { section: item.section });
                      }}
                    >
                      <View style={styles.rowLeft}>
                        <SettingsIcon name={item.icon} destructive={item.section === "Logout"} />
                        <View style={styles.copy}>
                          <Text style={[styles.rowTitle, item.section === "Logout" && styles.rowTitleDanger]}>{item.title}</Text>
                          {item.subtitle ? <Text style={styles.rowSubtitle}>{item.subtitle}</Text> : null}
                        </View>
                      </View>
                      <View style={styles.rowRight}>
                        {item.dot ? <View style={styles.dot} /> : null}
                        {item.value ? <Text style={styles.value}>{item.value}</Text> : null}
                        <Text style={styles.chevron}>›</Text>
                      </View>
                    </Pressable>
                    {!isLast ? <View style={styles.divider} /> : null}
                  </View>
                );
              })}
            </View>
          </View>
        ))}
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
    borderBottomColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, color: "#1A1C1C", fontWeight: "700" },
  title: { fontSize: 20, color: "#1A1C1C", fontWeight: "800" },
  content: { paddingTop: 12, paddingBottom: 28, gap: 16 },
  searchWrap: { paddingHorizontal: 12 },
  searchInput: {
    height: 40,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 12,
    color: "#1A1C1C",
    fontSize: 15,
  },
  groupWrap: { gap: 8 },
  groupLabel: { paddingHorizontal: 16, color: "#64748B", fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 },
  card: {
    marginHorizontal: 12,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(191,199,212,0.28)",
    overflow: "hidden",
  },
  row: {
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } : {}),
  },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  copy: { flex: 1, gap: 2 },
  rowTitle: { color: "#1A1C1C", fontSize: 15, fontWeight: "600" },
  rowTitleDanger: { color: "#B91C1C" },
  rowSubtitle: { color: "#6B7280", fontSize: 12 },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 6, marginLeft: 8 },
  value: { color: "#6B7280", fontSize: 13, fontWeight: "500" },
  chevron: { color: "#94A3B8", fontSize: 22, lineHeight: 22 },
  divider: { height: 1, backgroundColor: "#F1F5F9", marginLeft: 60 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#3B82F6", marginRight: 2 },
});
