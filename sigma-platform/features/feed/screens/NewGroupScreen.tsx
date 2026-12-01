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
import { useNewGroupData } from "../hooks/useNewGroupData";
import type { UserProfile } from "../hooks/useUserSearch";
import type { FeedStackParamList } from "../../../navigation/types";

export default function NewGroupScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const {
    groupName,
    setGroupName,
    query,
    setQuery,
    users,
    selectedUsers,
    selectedIds,
    toggleSelected,
    creating,
    createError,
    createGroup,
    usersLoading,
  } = useNewGroupData();

  const handleCreate = async () => {
    const result = await createGroup();
    if (result) {
      navigation.replace("GroupChat", result);
    }
  };

  const canCreate = groupName.trim().length > 0 && selectedIds.length >= 1 && !creating;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.headerIcon}>←</Text>
        </Pressable>
        <Text style={styles.title}>New Group</Text>
        <Pressable onPress={handleCreate} disabled={!canCreate}>
          {creating ? (
            <ActivityIndicator size="small" color="#7C3AED" />
          ) : (
            <Text style={[styles.createBtn, !canCreate && styles.createBtnDisabled]}>
              Create
            </Text>
          )}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.main} showsVerticalScrollIndicator={false}>
        {/* Group icon + name */}
        <View style={styles.groupTop}>
          <View style={styles.groupIconWrap}>
            <Text style={styles.groupIconEmoji}>👥</Text>
          </View>
          <TextInput
            value={groupName}
            onChangeText={setGroupName}
            style={styles.input}
            placeholder="Name this group"
            placeholderTextColor="#888888"
          />
        </View>

        {/* Error */}
        {createError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{createError}</Text>
          </View>
        ) : null}

        {/* Selected chips */}
        {selectedUsers.length > 0 ? (
          <View style={styles.selectedWrap}>
            {selectedUsers.map((u) => (
              <Pressable
                key={u.profileId}
                style={styles.chip}
                onPress={() => toggleSelected(String(u.profileId))}
              >
                <Text style={styles.chipText}>{u.fullName || u.userName} ✕</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Search */}
        <TextInput
          value={query}
          onChangeText={setQuery}
          style={styles.search}
          placeholder="Search people"
          placeholderTextColor="#888888"
        />

        {/* User list */}
        <Text style={styles.sectionTitle}>
          {usersLoading ? "LOADING USERS…" : `USERS (${users.length})`}
        </Text>

        {usersLoading ? (
          <View style={styles.centerWrap}>
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : users.length === 0 ? (
          <Text style={styles.emptyText}>No users found.</Text>
        ) : (
          users.map((u) => (
            <UserItem
              key={u.profileId}
              user={u}
              checked={selectedIds.includes(String(u.profileId))}
              onToggle={() => toggleSelected(String(u.profileId))}
            />
          ))
        )}

        {/* Creating overlay text */}
        {creating ? (
          <View style={styles.creatingWrap}>
            <ActivityIndicator color="#7C3AED" />
            <Text style={styles.creatingText}>Creating group on Ejabberd…</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function UserItem({
  user,
  checked,
  onToggle,
}: {
  user: UserProfile;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable style={styles.user} onPress={onToggle}>
      <View style={styles.userLeft}>
        {/* Avatar with initial */}
        <View style={[styles.avatar, checked && styles.avatarChecked]}>
          <Text style={styles.avatarText}>
            {(user.fullName || user.userName).charAt(0).toUpperCase()}
          </Text>
        </View>
        <View>
          <Text style={styles.name}>{user.fullName || user.userName}</Text>
          <Text style={styles.username}>@{user.userName}</Text>
        </View>
      </View>
      <View style={[styles.check, checked && styles.checked]}>
        {checked ? <Text style={styles.checkmark}>✓</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FAFAFA" },

  header: {
    height: 60,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerIcon: { fontSize: 22, color: "#1A1C1C" },
  title: { fontSize: 16, fontWeight: "700", color: "#1A1C1C" },
  createBtn: { fontSize: 16, fontWeight: "700", color: "#7C3AED" },
  createBtnDisabled: { color: "#C4B5FD" },

  main: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 100, gap: 16 },

  /* Group top */
  groupTop: { alignItems: "center", gap: 14 },
  groupIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 22,
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#7C3AED",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  groupIconEmoji: { fontSize: 40 },
  input: {
    width: "100%",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: "#F3F0FF",
    fontSize: 15,
    color: "#1A1C1C",
    borderWidth: 1,
    borderColor: "#DDD6FE",
  },

  /* Error */
  errorBox: {
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errorText: { color: "#DC2626", fontSize: 13, fontWeight: "600" },

  /* Selected chips */
  selectedWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    backgroundColor: "#F3F0FF",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#DDD6FE",
  },
  chipText: { fontSize: 13, color: "#7C3AED", fontWeight: "600" },

  /* Search */
  search: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#F3F3F4",
    fontSize: 14,
    color: "#1A1C1C",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  /* Section */
  sectionTitle: { fontSize: 11, fontWeight: "700", color: "#888888", letterSpacing: 1 },
  emptyText: { color: "#AAAAAA", textAlign: "center", fontSize: 14, paddingTop: 20 },
  centerWrap: { alignItems: "center", paddingTop: 20 },

  /* User row */
  user: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  userLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarChecked: { backgroundColor: "#7C3AED" },
  avatarText: { fontSize: 18, fontWeight: "800", color: "#FFFFFF" },
  name: { fontSize: 14, fontWeight: "600", color: "#1A1C1C" },
  username: { fontSize: 12, color: "#888888" },

  /* Checkbox */
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
  },
  checked: { backgroundColor: "#7C3AED", borderWidth: 0 },
  checkmark: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },

  /* Creating overlay */
  creatingWrap: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 20,
  },
  creatingText: { color: "#7C3AED", fontSize: 14, fontWeight: "600" },
});
