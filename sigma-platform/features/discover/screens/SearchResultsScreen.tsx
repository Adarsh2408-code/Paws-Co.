import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useEffect, useMemo, useState } from "react";
import ApiClient from "../../../services/ApiClient";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState, Skeleton } from "../../shared/components";
import type { DiscoverStackParamList } from "../../../navigation/types";
import {
  getFollowStatus,
  acceptFollowRequest,
  type FollowUiState,
} from "../../social/services/socialApi";

type SearchUser = {
  id: string;
  userName: string;
  fullName?: string | null;
  bio?: string | null;
  profileId?: number;
};

type SearchPost = {
  id: number;
  content?: string | null;
  mediaUrl?: string | null;
  created?: string;
};

const SEARCH_TABS = [
  { id: "users", label: "Users" },
  { id: "posts", label: "Posts" },
  { id: "products", label: "Products" },
] as const;

export default function SearchResultsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<DiscoverStackParamList>>();
  const route = useRoute<RouteProp<DiscoverStackParamList, "SearchResults">>();
  const [query, setQuery] = useState(route.params?.query ?? "");
  const [loading, setLoading] = useState(false);
  const [activeTabId, setActiveTabId] = useState<(typeof SEARCH_TABS)[number]["id"]>("users");
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [posts, setPosts] = useState<SearchPost[]>([]);
  const [followByUserId, setFollowByUserId] = useState<
    Record<string, { state: FollowUiState; pendingId: number | null }>
  >({});
  const isUsersTab = activeTabId === "users";
  const isPostsTab = activeTabId === "posts";
  const isProductsTab = activeTabId === "products";
  const normalizedQuery = query.trim().toLowerCase();
  const shouldSearch = normalizedQuery.length > 0;

  const filteredPosts = useMemo(() => {
    if (!shouldSearch) return [];
    return posts.filter((post) => `${post.content ?? ""}`.toLowerCase().includes(normalizedQuery));
  }, [posts, normalizedQuery, shouldSearch]);

  const productResults = useMemo(() => {
    if (!shouldSearch) return [];
    return filteredPosts
      .filter((post) => {
        const text = `${post.content ?? ""}`.toLowerCase();
        return text.includes("product") || text.includes("course") || text.includes("training") || text.includes("kit");
      })
      .slice(0, 12);
  }, [filteredPosts, shouldSearch]);

  useEffect(() => {
    if (!shouldSearch) {
      setUsers([]);
      setPosts([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      void (async () => {
        setLoading(true);
        try {
          const [usersRes, postsRes] = await Promise.all([
            ApiClient.get<SearchUser[]>("/UserDetails/search", { params: { query: normalizedQuery } }),
            ApiClient.get<SearchPost[]>("/Posts"),
          ]);
          setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
          setPosts(Array.isArray(postsRes.data) ? postsRes.data : []);
        } catch {
          setUsers([]);
          setPosts([]);
        } finally {
          setLoading(false);
        }
      })();
    }, 300);

    return () => clearTimeout(timer);
  }, [normalizedQuery, shouldSearch]);

  useEffect(() => {
    if (!isUsersTab || loading || users.length === 0 || !shouldSearch) return;
    void (async () => {
      try {
        const results = await Promise.all(
          users.map(async (u) => {
            try {
              const s = await getFollowStatus(u.id);
              return [u.id, { state: s.state, pendingId: s.pendingRequestId }] as const;
            } catch {
              return [u.id, { state: "none" as const, pendingId: null }] as const;
            }
          }),
        );
        setFollowByUserId((prev) => {
          const next = { ...prev };
          for (const [id, v] of results) {
            next[id] = v;
          }
          return next;
        });
      } catch {
        // ignore
      }
    })();
  }, [isUsersTab, loading, users, shouldSearch]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => Alert.alert("Search", "Type to search users and content.")}>
          <Text style={styles.headerIcon}>⌕</Text>
        </Pressable>
        <View style={styles.searchBox}>
          <TextInput value={query} onChangeText={setQuery} placeholder="Search..." placeholderTextColor="#64748B" style={styles.searchText} />
        </View>
        {query.length > 0 ? (
          <Pressable onPress={() => setQuery("")}>
            <Text style={styles.headerIcon}>✕</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => navigation.goBack()}>
            <Text style={styles.headerIcon}>☰</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.tabs}>
        {SEARCH_TABS.map((tab) => (
          <Pressable
            key={tab.id}
            onPress={() => {
              setActiveTabId(tab.id);
            }}
          >
            <Text style={[styles.tab, tab.id === activeTabId ? styles.tabActive : null]}>{tab.label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.main} showsVerticalScrollIndicator={false}>
        {loading ? <Skeleton variant="card" count={4} /> : null}
        {!shouldSearch ? (
          <EmptyState icon="⌕" title="Start typing to search" description="Results will load after you enter at least 1 character." />
        ) : null}
        {isPostsTab && shouldSearch && !loading && filteredPosts.length === 0 ? (
          <EmptyState icon="🔍" title="No results found" description="Try another search term." />
        ) : null}
        {isPostsTab && shouldSearch && !loading && filteredPosts.length > 0 ? (
          <View style={styles.resultsGrid}>
            {filteredPosts.map((post) => (
              <Pressable key={String(post.id)} onPress={() => navigation.navigate("PostDetails", { postId: String(post.id) })}>
                <Image source={{ uri: post.mediaUrl || "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=300&h=300&fit=crop" }} style={styles.gridCell} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {activeTabId === "users" && shouldSearch ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>All Users</Text>
            {loading ? <Skeleton variant="list" count={6} /> : null}
            {!loading ? (
              <View style={styles.userList}>
                {users.map((user) => (
                  <UserRow
                    key={String(user.id)}
                    username={user.userName}
                    name={user.fullName || "No name"}
                    followState={followByUserId[user.id]?.state ?? "none"}
                    onPressUser={() =>
                      navigation.navigate("UserProfile", {
                        userId: user.id,
                        userName: user.userName,
                        fullName: user.fullName || user.userName,
                        bio: user.bio ?? undefined,
                        avatarUrl: "",
                      })
                    }
                    onPressFollow={async () => {
                      const cur = followByUserId[user.id] ?? { state: "none" as FollowUiState, pendingId: null };
                      try {
                        if (cur.state === "following" || cur.state === "pendingOutgoing") {
                          await ApiClient.delete(`/Follows/${user.id}`);
                        } else if (cur.state === "pendingIncoming" && cur.pendingId != null) {
                          await acceptFollowRequest(cur.pendingId);
                        } else {
                          await ApiClient.post(`/Follows/${user.id}`);
                        }
                        const s = await getFollowStatus(user.id);
                        setFollowByUserId((prev) => ({
                          ...prev,
                          [user.id]: { state: s.state, pendingId: s.pendingRequestId },
                        }));
                      } catch {
                        Alert.alert("Error", "Could not update follow for this user.");
                      }
                    }}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {isProductsTab && shouldSearch ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Commerce</Text>
            {loading ? <Skeleton variant="card" count={2} /> : null}
            {!loading && productResults.length === 0 ? <EmptyState icon="🛒" title="No matching products" description="Try searching for product or course keywords." /> : null}
            {!loading && productResults.length > 0 ? (
              <View style={styles.userList}>
                {productResults.map((item) => (
                  <Pressable key={String(item.id)} style={styles.commerceCard} onPress={() => navigation.navigate("PostDetails", { postId: String(item.id) })}>
                    <Text style={styles.commerceTitle}>{(item.content || "Product listing").slice(0, 42)}</Text>
                    <Text style={styles.commerceCopy}>{item.content || "Open to view details"}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function followSearchLabel(s: FollowUiState): { label: string; muted: boolean } {
  if (s === "following") return { label: "Following", muted: true };
  if (s === "pendingOutgoing") return { label: "Requested", muted: true };
  if (s === "pendingIncoming") return { label: "Accept", muted: false };
  return { label: "Follow", muted: false };
}

function UserRow({
  username,
  name,
  followState,
  onPressUser,
  onPressFollow,
}: {
  username: string;
  name: string;
  followState: FollowUiState;
  onPressUser: () => void;
  onPressFollow: () => void;
}) {
  const { label, muted } = followSearchLabel(followState);
  return (
    <View style={styles.userRow}>
      <Pressable style={styles.userLeft} onPress={onPressUser}>
        <View style={styles.avatar} />
        <View>
          <Text style={styles.username}>{username}</Text>
          <Text style={styles.subtext}>{name}</Text>
        </View>
      </Pressable>
      <Pressable style={[styles.followBtn, muted ? styles.followedBtn : null]} onPress={onPressFollow}>
        <Text style={[styles.followBtnText, muted ? styles.followedBtnText : null]}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F9F9F9" },
  header: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 5, height: 56, backgroundColor: "rgba(255,255,255,0.92)", flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 10 },
  headerIcon: { fontSize: 18, color: "#0F172A" },
  searchBox: { flex: 1, backgroundColor: "#F3F3F4", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  searchText: { color: "#1A1C1C", fontSize: 14, padding: 0 },
  tabs: { position: "absolute", top: 56, left: 0, right: 0, zIndex: 4, height: 44, backgroundColor: "rgba(255,255,255,0.92)", borderBottomWidth: 1, borderBottomColor: "#EEEEEE", flexDirection: "row", alignItems: "center", paddingHorizontal: 4 },
  tab: { paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: "#64748B" },
  tabActive: { color: "#2563EB", borderBottomWidth: 2, borderBottomColor: "#2563EB" },
  main: { paddingTop: 100, paddingBottom: 80, gap: 32 },
  resultsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 2, height: 260 },
  gridCell: { width: "33%", height: 86, backgroundColor: "#DDDDDD" },
  section: { paddingHorizontal: 16, gap: 16 },
  sectionTitle: { fontWeight: "800", fontSize: 18, color: "#1A1C1C" },
  userList: { gap: 20 },
  userRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  userLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 12, backgroundColor: "#DDDDDD" },
  username: { fontWeight: "600", color: "#1A1C1C" },
  subtext: { fontSize: 12, color: "#666666" },
  followBtn: { backgroundColor: "#0095F6", borderRadius: 6, paddingHorizontal: 14, paddingVertical: 6 },
  followBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
  followedBtn: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DBDBDB",
  },
  followedBtnText: { color: "#262626" },
  commerceCard: { borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", padding: 12, gap: 8 },
  commerceTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  commerceCopy: { fontSize: 13, color: "#475569" },
});
