import { useCallback, useEffect, useState } from "react";
import { FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getAcceptedConnections, getFollowersList, getFollowingList, type ProfileListItem } from "../services/socialApi";
import { getMutualConnections } from "../../discover/services/profileRelationshipService";
import type { DiscoverStackParamList, FeedStackParamList, ProfileStackParamList } from "../../../navigation/types";
import { ScreenLoader } from "../../shared/components";

type ParamList = DiscoverStackParamList & FeedStackParamList & ProfileStackParamList;

export default function ProfilePeopleListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamList>>();
  const route = useRoute<RouteProp<ParamList, "ProfilePeopleList">>();
  const { userId, mode, title } = route.params;

  const [items, setItems] = useState<ProfileListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === "mutual") {
        const mutual = await getMutualConnections(userId);
        setItems(
          mutual.map((m) => ({
            userId: m.userId,
            userName: m.userName,
            fullName: m.fullName,
            profileImage: m.profileImage,
            accountType: 1,
            isVerified: false,
          })),
        );
      } else if (mode === "connections") {
        setItems(await getAcceptedConnections(userId));
      } else if (mode === "followers") {
        setItems(await getFollowersList(userId));
      } else {
        setItems(await getFollowingList(userId));
      }
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [userId, mode]);

  useEffect(() => {
    void load();
  }, [load]);

  const headerTitle =
    title ??
    (mode === "mutual"
      ? "Shared connections"
      : mode === "connections"
        ? "Connections"
        : mode === "followers"
          ? "Followers"
          : "Following");

  if (loading) {
    return <ScreenLoader label="Loading…" />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>{headerTitle}</Text>
        <View style={{ width: 28 }} />
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.userId}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No people to show.</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() =>
              navigation.navigate("UserProfile", {
                userId: item.userId,
                userName: item.userName,
                fullName: item.fullName,
                avatarUrl: item.profileImage ?? undefined,
              })
            }
          >
            {item.profileImage ? (
              <Image source={{ uri: item.profileImage }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPh]} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.fullName || item.userName}</Text>
              <Text style={styles.meta}>@{item.userName}</Text>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  top: {
    height: 52,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  back: { fontSize: 22, fontWeight: "700", color: "#1A1C1C" },
  title: { fontSize: 16, fontWeight: "800", color: "#1A1C1C" },
  list: { paddingVertical: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F4F4F5",
  },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#E5E7EB" },
  avatarPh: { backgroundColor: "#CBD5E1" },
  name: { fontSize: 15, fontWeight: "700", color: "#0F172A" },
  meta: { fontSize: 13, color: "#64748B", marginTop: 2 },
  empty: { textAlign: "center", color: "#64748B", marginTop: 32, paddingHorizontal: 24 },
});
