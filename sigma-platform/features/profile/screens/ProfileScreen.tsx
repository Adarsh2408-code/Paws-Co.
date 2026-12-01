import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import ProfileHero from "../components/ProfileHero";
import { useProfileScreenData } from "../hooks/useProfileScreenData";
import { EmptyState, ScreenLoader } from "../../shared/components";
import type { ProfileStackParamList } from "../../../navigation/types";
import { useAuth } from "../../../navigation/AuthContext";

function ProfileVideoTile({ uri }: { uri: string }) {
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });

  useEffect(() => {
    player.play();
  }, [player]);

  return <VideoView player={player} style={styles.tileImage} contentFit="cover" nativeControls={false} />;
}

export default function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const { isEnterprise, user } = useAuth();
  const myId = user && (user as { id?: string }).id ? String((user as { id?: string }).id) : "";
  const { profile, screenModel, userPosts, userStories, savedPosts, ready } = useProfileScreenData();
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

  const displayPosts = activeTabId === "saved" ? savedPosts : userPosts;

  useEffect(() => {
    if (screenModel) {
      setActiveTabId(screenModel.defaultActiveTabId);
    }
  }, [screenModel]);

  if (!ready || !profile || !screenModel || !activeTabId) {
    return <ScreenLoader label="Loading profile..." />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topAppBar}>
        <View>
          <Text style={styles.topTitle}>{screenModel.header.title}</Text>
          <Text style={styles.topSubtitle}>{screenModel.header.subtitle}</Text>
        </View>
        <View style={styles.topActions}>
          <Pressable onPress={() => navigation.navigate("ProfileInsights")} hitSlop={8}>
            <Text style={styles.editLink}>Insights</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate("ConnectionRequests")} hitSlop={8}>
            <Text style={styles.editLink}>Requests</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate("NetworkSearch")} hitSlop={8}>
            <Text style={styles.editLink}>Network</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate("EditProfile")} hitSlop={8}><Text style={styles.editLink}>Edit</Text></Pressable>
          <Pressable onPress={() => navigation.navigate("Settings")} hitSlop={8}>
            <Text style={styles.topMenu}>⚙</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.main} showsVerticalScrollIndicator={false}>
        {isEnterprise ? (
          <View style={styles.dashboardShell}>
            <Text style={styles.dashboardTitle}>Enterprise Dashboards</Text>
            <Text style={styles.dashboardCopy}>Marketing analytics, product performance, and education metrics surfaces appear here.</Text>
            <Pressable style={styles.dashboardBtn} onPress={() => navigation.navigate("RoleDashboard")}>
              <Text style={styles.dashboardBtnText}>Open dashboard</Text>
            </Pressable>
          </View>
        ) : null}
        {!isEnterprise ? (
          <View style={styles.dashboardShell}>
            <Text style={styles.dashboardTitle}>Role Experience</Text>
            <Text style={styles.dashboardCopy}>Open your user-type screen to preview enabled modules.</Text>
            <View style={styles.quickActions}>
              <Pressable style={styles.dashboardBtn} onPress={() => navigation.navigate("RoleDashboard")}>
                <Text style={styles.dashboardBtnText}>Open screen</Text>
              </Pressable>
              <Pressable style={styles.dashboardGhostBtn} onPress={() => navigation.navigate("BusinessProfile")}>
                <Text style={styles.dashboardGhostBtnText}>Business profile</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
        <ProfileHero
          profile={profile}
          hideActions={true}
          onPressFollowers={
            myId
              ? () => navigation.navigate("ProfilePeopleList", { userId: myId, mode: "followers" })
              : undefined
          }
          onPressFollowing={
            myId
              ? () => navigation.navigate("ProfilePeopleList", { userId: myId, mode: "following" })
              : undefined
          }
          onPressConnections={
            myId ? () => navigation.navigate("ProfilePeopleList", { userId: myId, mode: "connections" }) : undefined
          }
        />
        {userStories.length > 0 ? (
          <View style={styles.storySection}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyRail}>
              {userStories.map((story) => {
                const expired = new Date(story.expiration).getTime() <= Date.now();
                return (
                  <Pressable
                    key={String(story.id)}
                    style={styles.storyItem}
                    onPress={() => navigation.navigate("PostDetails", { postId: String(story.postId) })}
                  >
                    <View style={[styles.storyRing, expired && styles.storyRingExpired]}>
                      <Image source={{ uri: story.mediaUrl as string }} style={[styles.storyImage, expired && styles.storyImageExpired]} />
                      {expired ? <View style={styles.expiredOverlay} /> : null}
                    </View>
                    <Text numberOfLines={1} style={[styles.storyLabel, expired && styles.storyLabelExpired]}>
                      {(story.content || "Story").trim() || "Story"}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}
        <View style={styles.segmentWrap}>
          {screenModel.tabs.map((tab) => (
            <Pressable
              key={tab.id}
              style={[styles.segment, tab.id === activeTabId && styles.segmentActive]}
              onPress={() => setActiveTabId(tab.id)}
            >
              <Text style={[styles.segmentText, tab.id === activeTabId && styles.segmentTextActive]}>{tab.label}</Text>
            </Pressable>
          ))}
        </View>
        {displayPosts.length === 0 ? (
          <EmptyState
            icon={activeTabId === "saved" ? "🔖" : "🖼️"}
            title={activeTabId === "saved" ? "No saved posts" : "No posts yet"}
            description={
              activeTabId === "saved"
                ? "Posts you save will appear here."
                : "Share your first creation to populate your profile."
            }
          />
        ) : (
          <View style={styles.placeholderGrid}>
            {displayPosts.map((post, index) => (
              <Pressable
                key={post.id}
                style={[styles.tile, index % 3 !== 2 && styles.tileGap]}
                onPress={() => navigation.navigate("PostDetails", { postId: String(post.id) })}
              >
                {post.mediaUrl && isVideoPost(post) ? (
                  <ProfileVideoTile uri={post.mediaUrl} />
                ) : post.mediaUrl ? (
                  <Image source={{ uri: post.mediaUrl }} style={styles.tileImage} />
                ) : (
                  <View style={styles.tileEmpty}>
                    <Text style={styles.tileLetter}>{post.content?.charAt(0) || "P"}</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function isVideoPost(post: { mediaUrl?: string | null; postType?: number }): post is { mediaUrl: string; postType?: number } {
  return Boolean(post.mediaUrl && (post.postType === 3 || /\.(mp4|mov|webm|m3u8)(\?|$)/i.test(post.mediaUrl)));
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  loader: { marginTop: 24 },
  topActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  editLink: { color: "#2563EB", fontSize: 14, fontWeight: "700" },
  topAppBar: {
    height: 64,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#1A1C1C",
  },
  topSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  topMenu: {
    fontSize: 26,
    color: "#3F4752",
    fontWeight: "700",
  },
  main: {
    maxWidth: 672,
    width: "100%",
    alignSelf: "center",
    paddingBottom: 100,
  },
  dashboardShell: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#F8FAFC",
    padding: 12,
    gap: 4,
  },
  dashboardTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  dashboardCopy: { fontSize: 12, color: "#475569" },
  dashboardBtn: { alignSelf: "flex-start", marginTop: 4, backgroundColor: "#0F172A", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  dashboardBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  quickActions: { flexDirection: "row", gap: 8, marginTop: 4 },
  dashboardGhostBtn: { alignSelf: "flex-start", borderRadius: 8, borderWidth: 1, borderColor: "#CBD5E1", backgroundColor: "#FFFFFF", paddingHorizontal: 10, paddingVertical: 6 },
  dashboardGhostBtnText: { color: "#334155", fontSize: 12, fontWeight: "700" },
  storySection: {
    marginTop: 6,
    paddingTop: 8,
    paddingBottom: 6,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#F0F0F0",
  },
  storyRail: {
    paddingHorizontal: 12,
    gap: 10,
  },
  storyItem: {
    width: 78,
    alignItems: "center",
    gap: 6,
  },
  storyRing: {
    width: 70,
    height: 70,
    borderRadius: 35,
    padding: 2,
    borderWidth: 2,
    borderColor: "#D4D9E0",
    overflow: "hidden",
  },
  storyRingExpired: {
    borderColor: "#B8BEC8",
  },
  storyImage: {
    width: "100%",
    height: "100%",
    borderRadius: 33,
  },
  storyImageExpired: {
    opacity: 0.75,
  },
  expiredOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(107,114,128,0.55)",
  },
  storyLabel: {
    width: "100%",
    textAlign: "center",
    fontSize: 12,
    color: "#3F4752",
  },
  storyLabelExpired: {
    color: "#6B7280",
  },
  segmentWrap: {
    marginHorizontal: 16,
    marginTop: 4,
    backgroundColor: "#F3F3F4",
    borderRadius: 12,
    padding: 4,
    flexDirection: "row",
    gap: 6,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 10,
  },
  segmentActive: {
    backgroundColor: "#FFFFFF",
  },
  segmentText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6B7280",
  },
  segmentTextActive: {
    color: "#1A1C1C",
  },
  placeholderGrid: {
    marginTop: 14,
    paddingHorizontal: 16,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    rowGap: 8,
  },
  tile: {
    width: "32%",
    aspectRatio: 1,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    overflow: "hidden",
  },
  tileGap: {
    marginRight: "2%",
  },
  tileImage: {
    width: "100%",
    height: "100%",
  },
  tileEmpty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  tileLetter: {
    fontSize: 24,
    fontWeight: "800",
    color: "#CBD5E1",
  },
});
