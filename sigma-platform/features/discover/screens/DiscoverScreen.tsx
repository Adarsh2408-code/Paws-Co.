import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";
import DiscoverPostsMasonry from "../components/DiscoverPostsMasonry";
import { useDiscoverData } from "../hooks/useDiscoverData";
import { postDetailsIconXml, postLikeIconXml, tintPostIcon } from "../../shared/icons/postIcons";
import type { DiscoverStackParamList } from "../../../navigation/types";
import type { Post } from "../../feed/types/feed.types";
import { getSuggestedAccounts, getTrendingAccounts, type ProfileListItem } from "../../social/services/socialApi";

function PeopleStrip({
  title,
  people,
  onPressUser,
}: {
  title: string;
  people: ProfileListItem[];
  onPressUser: (p: ProfileListItem) => void;
}) {
  if (!people.length) return null;
  return (
    <View style={stripStyles.wrap}>
      <Text style={stripStyles.title}>{title}</Text>
      <FlatList
        horizontal
        data={people}
        keyExtractor={(p) => p.userId}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={stripStyles.rail}
        renderItem={({ item }) => (
          <Pressable style={stripStyles.card} onPress={() => onPressUser(item)}>
            {item.profileImage ? (
              <Image source={{ uri: item.profileImage }} style={stripStyles.avatar} />
            ) : (
              <View style={[stripStyles.avatar, stripStyles.avatarPh]} />
            )}
            <Text numberOfLines={1} style={stripStyles.name}>
              {item.userName}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const stripStyles = StyleSheet.create({
  wrap: { marginBottom: 20 },
  title: { fontSize: 16, fontWeight: "800", color: "#0F172A", marginBottom: 10, paddingHorizontal: 4 },
  rail: { gap: 12, paddingHorizontal: 4 },
  card: { width: 76, alignItems: "center", gap: 6 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: "#E2E8F0" },
  avatarPh: { backgroundColor: "#CBD5E1" },
  name: { fontSize: 11, fontWeight: "700", color: "#334155", maxWidth: 76, textAlign: "center" },
});

export default function DiscoverScreen() {
  const { chips, posts, loading } = useDiscoverData();
  const navigation = useNavigation<NativeStackNavigationProp<DiscoverStackParamList>>();
  const [activeChipId, setActiveChipId] = useState<string>("all");
  const [searchDraft, setSearchDraft] = useState("");
  const [trendingPeople, setTrendingPeople] = useState<ProfileListItem[]>([]);
  const [pymk, setPymk] = useState<ProfileListItem[]>([]);
  const [creators, setCreators] = useState<ProfileListItem[]>([]);
  const [businesses, setBusinesses] = useState<ProfileListItem[]>([]);

  useEffect(() => {
    if (!chips.length) return;
    const preferred = chips.find((c) => c.active)?.id ?? chips[0].id;
    setActiveChipId((prev) => {
      const stillValid = chips.some((c) => c.id === prev);
      return stillValid ? prev : preferred;
    });
  }, [chips]);

  useEffect(() => {
    void (async () => {
      try {
        setTrendingPeople(await getTrendingAccounts(18));
      } catch {
        setTrendingPeople([]);
      }
      try {
        setPymk(await getSuggestedAccounts(0, 18));
      } catch {
        setPymk([]);
      }
      try {
        setCreators(await getSuggestedAccounts(1, 12));
      } catch {
        setCreators([]);
      }
      try {
        setBusinesses(await getSuggestedAccounts(2, 12));
      } catch {
        setBusinesses([]);
      }
    })();
  }, []);

  const openUser = useCallback(
    (p: ProfileListItem) => {
      navigation.navigate("UserProfile", {
        userId: p.userId,
        userName: p.userName,
        fullName: p.fullName,
        avatarUrl: p.profileImage ?? undefined,
      });
    },
    [navigation],
  );

  const onSearchChange = useCallback(
    (value: string) => {
      setSearchDraft(value);
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        navigation.navigate("SearchResults", { query: trimmed });
        setSearchDraft("");
      }
    },
    [navigation],
  );

  const onOpenPostDetails = useCallback(
    (post: Post) => {
      navigation.navigate("PostDetails", { postId: post.id });
    },
    [navigation],
  );

  const filteredPosts = useMemo(() => {
    const normalizedChip = activeChipId.toLowerCase();
    const visible = posts.filter((post) => {
      const hasMedia = Boolean(post.image && post.image.length > 0);
      if (!hasMedia) return false;
      if (normalizedChip === "all") return true;
      if (normalizedChip === "reels") return post.feedKind === "reel" || post.mediaType === "video";
      const haystack = `${post.caption || ""} ${post.hashtags || ""} ${post.location || ""}`.toLowerCase();
      return haystack.includes(normalizedChip);
    });
    // Ensure stable unique keys in masonry even when backend duplicates IDs.
    const seen = new Set<string>();
    return visible.filter((post, idx) => {
      const key = `${post.id}-${post.image}-${idx}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [activeChipId, posts]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <View style={styles.brandRow}>
              <SvgXml xml={tintPostIcon(postDetailsIconXml, "#2563EB")} width={18} height={18} />
              <Text style={styles.brand}>Explore</Text>
            </View>
          </View>
          <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel="Likes">
            <SvgXml xml={tintPostIcon(postLikeIconXml, "#64748B")} width={22} height={22} />
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={searchDraft}
            onChangeText={onSearchChange}
            style={styles.searchInput}
            placeholder="Search projects, prints, reels…"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
          />
        </View>

        <FlatList
          data={chips}
          keyExtractor={(chip) => chip.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsRail}
          contentContainerStyle={styles.chipsContainer}
          ItemSeparatorComponent={() => <View style={styles.chipSpacer} />}
          renderItem={({ item: chip }) => {
            const active = chip.id === activeChipId;
            return (
              <Pressable
                onPress={() => setActiveChipId(chip.id)}
                style={[styles.chip, active ? styles.chipActive : styles.chipInactive]}
              >
                <Text style={[styles.chipLabel, active ? styles.chipLabelActive : styles.chipLabelInactive]}>{chip.label}</Text>
              </Pressable>
            );
          }}
        />
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loaderHint}>Loading picks…</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <PeopleStrip title="Trending accounts" people={trendingPeople} onPressUser={openUser} />
          <PeopleStrip title="People you may know" people={pymk} onPressUser={openUser} />
          <PeopleStrip title="Suggested creators" people={creators} onPressUser={openUser} />
          <PeopleStrip title="Suggested businesses" people={businesses} onPressUser={openUser} />
          <DiscoverPostsMasonry posts={filteredPosts} onPressPost={onOpenPostDetails} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  headerTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brand: { fontSize: 28, fontWeight: "800", color: "#0F172A", letterSpacing: -0.8 },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  searchIcon: { fontSize: 17, color: "#64748B", fontWeight: "600" },
  searchInput: { flex: 1, fontSize: 15, color: "#0F172A", paddingVertical: 0, fontWeight: "500" },
  chipsRail: { flexGrow: 0 },
  chipsContainer: { paddingRight: 24, paddingBottom: 2 },
  chipSpacer: { width: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  chipActive: { backgroundColor: "#0F172A" },
  chipInactive: { backgroundColor: "#EEF2F6" },
  chipLabel: { fontSize: 13, fontWeight: "700" },
  chipLabelActive: { color: "#FFFFFF" },
  chipLabelInactive: { color: "#475569" },
  loader: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  loaderHint: { fontSize: 14, color: "#64748B", fontWeight: "500" },
  content: { paddingBottom: 96 },
});
