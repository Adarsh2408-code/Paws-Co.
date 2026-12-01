import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { FeedStackParamList } from "../../../navigation/types";
import { useUserSearch, type UserProfile } from "../hooks/useUserSearch";

export default function StartConversationScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const { users, query, setQuery, loading, error } = useUserSearch({ prefillAllOnEmpty: true });

  const openChat = (user: UserProfile) => {
    // chatId = recipient's profileId as string (their Ejabberd username)
    navigation.navigate("Chat", { chatId: String(user.profileId) });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.headerIcon}>←</Text>
        </Pressable>
        <Text style={styles.title}>New Message</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.main} showsVerticalScrollIndicator={false}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          style={styles.search}
          placeholder="Search people by name or username"
          placeholderTextColor="#666666"
        />

        <Pressable style={styles.group} onPress={() => navigation.navigate("NewGroup")}>
          <View style={styles.groupIcon} />
          <Text style={styles.groupText}>Create a Group</Text>
        </Pressable>

        {loading ? (
          <View style={styles.centerWrap}>
            <ActivityIndicator color="#0095F6" />
            <Text style={styles.loadingText}>Loading users…</Text>
          </View>
        ) : error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : users.length === 0 ? (
          <Text style={styles.emptyText}>No users found.</Text>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>USERS</Text>
            {users.map((user) => (
              <UserRow key={user.profileId} user={user} onPress={openChat} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function UserRow({
  user,
  onPress,
}: {
  user: UserProfile;
  onPress: (user: UserProfile) => void;
}) {
  return (
    <Pressable style={styles.user} onPress={() => onPress(user)}>
      <View style={styles.userLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(user.fullName || user.userName).charAt(0).toUpperCase()}</Text>
        </View>
        <View>
          <Text style={styles.name}>{user.fullName || user.userName}</Text>
          <Text style={styles.username}>@{user.userName}</Text>
        </View>
      </View>
      <View style={styles.msgBtn}>
        <Text style={styles.msgBtnText}>Message</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F9F9F9" },
  header: {
    height: 60,
    paddingHorizontal: 16,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerIcon: { fontSize: 22, color: "#1A1C1C" },
  title: { fontSize: 16, fontWeight: "700", color: "#1A1C1C" },
  main: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 80, gap: 20 },
  search: {
    backgroundColor: "#F3F3F4",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    color: "#1A1C1C",
  },
  group: { flexDirection: "row", alignItems: "center", gap: 12 },
  groupIcon: { width: 48, height: 48, borderRadius: 10, backgroundColor: "#0095F6" },
  groupText: { fontSize: 15, fontWeight: "600", color: "#1A1C1C" },
  section: { gap: 12 },
  sectionTitle: { fontSize: 11, fontWeight: "700", color: "#888888", letterSpacing: 1 },
  centerWrap: { alignItems: "center", paddingTop: 40, gap: 10 },
  loadingText: { color: "#888888", fontSize: 13 },
  errorText: { color: "#DC2626", textAlign: "center", fontSize: 13, marginTop: 20 },
  emptyText: { color: "#888888", textAlign: "center", fontSize: 14, marginTop: 40 },
  user: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  userLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#0095F6",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#FFFFFF", fontWeight: "800", fontSize: 18 },
  name: { fontSize: 14, fontWeight: "600", color: "#1A1C1C" },
  username: { fontSize: 12, color: "#666666" },
  msgBtn: {
    backgroundColor: "#0095F6",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  msgBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
});
