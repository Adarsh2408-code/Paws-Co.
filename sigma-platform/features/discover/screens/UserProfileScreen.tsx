import { CommonActions } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { VideoView, useVideoPlayer } from "expo-video";
import {
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import ApiClient from "../../../services/ApiClient";
import ProfileHero from "../../profile/components/ProfileHero";
import type { ProfileSummary } from "../../profile/types/profile.types";
import type { DiscoverStackParamList, FeedStackParamList, ProfileStackParamList } from "../../../navigation/types";
import { ScreenLoader } from "../../shared/components";
import { useAuth } from "../../../navigation/AuthContext";
import RestAuthService from "../../../services/RestAuthService";
import type { CompanyDetailDto } from "../../auth/types/auth.types";
import BusinessContactSheet from "../../profile/components/BusinessContactSheet";
import {
  getMutualConnections,
  getPublicCompanyTeam,
  getUserEmployment,
  type CompanyTeamMemberPublic,
  type UserEmployment,
} from "../services/profileRelationshipService";
import { fetchPublishedCourses } from "../../learning/services/courseService";
import {
  blockUser,
  getConnectionCount,
  getConnectionStatus,
  getFollowStatus,
  muteUser,
  recordProfileView,
  removeConnection,
  reportUser,
  sendConnectionRequest,
  cancelConnectionRequest,
  acceptConnectionRequest,
  acceptFollowRequest,
  type ConnectionUiState,
  type FollowUiState,
} from "../../social/services/socialApi";

type AnyProfileStack = DiscoverStackParamList & FeedStackParamList & ProfileStackParamList;

function ProfileVideoMedia({ uri, style }: { uri: string; style: object }) {
  const player = useVideoPlayer({ uri }, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });

  useEffect(() => {
    player.play();
  }, [player]);

  return <VideoView player={player} style={style} contentFit="cover" nativeControls={false} />;
}

type BackendPost = {
  id: number;
  userName?: string;
  content: string;
  mediaUrl?: string | null;
  postType?: number;
  created?: string;
};

type BackendStory = {
  id: number;
  postId: number;
  mediaUrl?: string | null;
  content?: string | null;
  expiration: string;
  created: string;
  authorUserId: string;
};

export default function UserProfileScreen() {
  const { user: currentUser } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<AnyProfileStack>>();
  const route = useRoute<RouteProp<AnyProfileStack, "UserProfile">>();
  const { userId, userName, fullName, bio, avatarUrl } = route.params;

  const currentUserId = (currentUser as any)?.id ? String((currentUser as any).id) : "";
  const isOwnProfile = String(userId) === currentUserId;

  const [followers, setFollowers] = useState("0");
  const [following, setFollowing] = useState("0");
  const [posts, setPosts] = useState("0");
  const [userPosts, setUserPosts] = useState<BackendPost[]>([]);
  const [userStories, setUserStories] = useState<BackendStory[]>([]);
  const [followState, setFollowState] = useState<FollowUiState>("none");
  const [followPendingId, setFollowPendingId] = useState<number | null>(null);
  const [followBusy, setFollowBusy] = useState(false);
  const isFollowing = followState === "following";
  const [loading, setLoading] = useState(true);
  const [companyTab, setCompanyTab] = useState<"feed" | "products" | "courses">("feed");
  const [contentSearch, setContentSearch] = useState("");
  const [companyDetail, setCompanyDetail] = useState<CompanyDetailDto | null>(null);
  const [companyTeam, setCompanyTeam] = useState<CompanyTeamMemberPublic[]>([]);
  const [contactVisible, setContactVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [mutualNames, setMutualNames] = useState<string[]>([]);
  const [employment, setEmployment] = useState<UserEmployment[]>([]);
  const [accountType, setAccountType] = useState<number | undefined>(undefined);
  const [personVerified, setPersonVerified] = useState(false);
  const [connectionCount, setConnectionCount] = useState("0");
  const [connState, setConnState] = useState<ConnectionUiState>("none");
  const [connPendingId, setConnPendingId] = useState<number | null>(null);
  const [connectBusy, setConnectBusy] = useState(false);
  const viewedRef = useRef(false);

  const loadProfile = async () => {
    const [followersRes, followingRes, postsRes, storiesRes] = await Promise.all([
      ApiClient.get<number>(`/Follows/${userId}/followers/count`),
      ApiClient.get<number>(`/Follows/${userId}/following/count`),
      ApiClient.get<BackendPost[]>(`/Posts`, { params: { userId } }),
      ApiClient.get<BackendStory[]>(`/Stories`, { params: { activeOnly: true } }),
    ]);

    setFollowers(String(followersRes.data ?? 0));
    setFollowing(String(followingRes.data ?? 0));
    const loadedPosts = Array.isArray(postsRes.data) ? postsRes.data : [];
    const userIdNormalized = String(userId).toLowerCase();
    const mediaPosts = loadedPosts.filter(
      (post) => post.postType !== 4 && typeof post.mediaUrl === "string" && post.mediaUrl.length > 0,
    );
    const storyPostIds = new Set(
      loadedPosts
        .filter((post) => post.postType === 4)
        .map((post) => Number(post.id))
        .filter((id) => Number.isFinite(id)),
    );
    const loadedStories = Array.isArray(storiesRes.data) ? storiesRes.data : [];
    const ownStories = loadedStories
      .filter((story) => {
        const byAuthor = String(story.authorUserId).toLowerCase() === userIdNormalized;
        const byPost = storyPostIds.has(Number(story.postId));
        const isActive = new Date(story.expiration).getTime() > Date.now();
        return (byAuthor || byPost) && isActive && typeof story.mediaUrl === "string" && story.mediaUrl.length > 0;
      })
      .sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime());

    setUserPosts(mediaPosts);
    setUserStories(ownStories);
    setPosts(String(mediaPosts.length));
  };

  useEffect(() => {
    viewedRef.current = false;
  }, [userId]);

  useEffect(() => {
    void (async () => {
      try {
        await loadProfile();
        try {
          const company = await RestAuthService.getCompanyDetailByUserId(userId);
          setCompanyDetail(company);
          if (company?.id != null) {
            try {
              setCompanyTeam(await getPublicCompanyTeam(company.id));
            } catch {
              setCompanyTeam([]);
            }
          } else {
            setCompanyTeam([]);
          }
        } catch {
          setCompanyDetail(null);
          setCompanyTeam([]);
        }
        try {
          const [mutual, jobs] = await Promise.all([getMutualConnections(userId), getUserEmployment(userId)]);
          setMutualNames(mutual.map((m) => m.fullName || m.userName));
          setEmployment(jobs);
        } catch {
          setMutualNames([]);
          setEmployment([]);
        }
        try {
          const detailRes = await ApiClient.get<Record<string, unknown>>(`/UserDetails/${encodeURIComponent(userId)}`);
          const d = detailRes.data;
          if (d && typeof d === "object") {
            setAccountType(typeof d.accountType === "number" ? d.accountType : undefined);
            setPersonVerified(Boolean(d.isVerified));
          }
        } catch {
          setAccountType(undefined);
          setPersonVerified(false);
        }
        try {
          setConnectionCount(String(await getConnectionCount(userId)));
        } catch {
          setConnectionCount("0");
        }
        if (currentUserId && !isOwnProfile) {
          try {
            const st = await getConnectionStatus(userId);
            setConnState(st.state);
            setConnPendingId(st.pendingRequestId);
          } catch {
            setConnState("none");
            setConnPendingId(null);
          }
          try {
            const fs = await getFollowStatus(userId);
            setFollowState(fs.state);
            setFollowPendingId(fs.pendingRequestId);
          } catch {
            setFollowState("none");
            setFollowPendingId(null);
          }
          if (!viewedRef.current) {
            viewedRef.current = true;
            void recordProfileView(userId);
          }
        }
      } catch {
        // Keep 0 counters when API is unavailable.
      } finally {
        setLoading(false);
      }
    })();
  }, [userId, currentUserId, isOwnProfile]);

  const handleFollowToggle = async () => {
    if (followBusy) return;
    setFollowBusy(true);
    try {
      if (followState === "following" || followState === "pendingOutgoing") {
        await ApiClient.delete(`/Follows/${userId}`);
      } else if (followState === "pendingIncoming" && followPendingId != null) {
        await acceptFollowRequest(followPendingId);
      } else {
        await ApiClient.post(`/Follows/${userId}`);
      }
      const fs = await getFollowStatus(userId);
      setFollowState(fs.state);
      setFollowPendingId(fs.pendingRequestId);
      await loadProfile();
    } catch {
      Alert.alert("Error", "Failed to update follow state. Please try again.");
    } finally {
      setFollowBusy(false);
    }
  };

  const connectionCtaLabel =
    connState === "connected"
      ? "Remove connection"
      : connState === "pendingOutgoing"
        ? "Cancel request"
        : connState === "pendingIncoming"
          ? "Accept request"
          : "Connect";

  const handleConnectionToggle = async () => {
    if (connectBusy || !currentUserId || isOwnProfile) return;
    setConnectBusy(true);
    try {
      if (connState === "connected") {
        await removeConnection(userId);
        setConnState("none");
        setConnPendingId(null);
      } else if (connState === "pendingOutgoing" && connPendingId != null) {
        await cancelConnectionRequest(connPendingId);
        setConnState("none");
        setConnPendingId(null);
      } else if (connState === "pendingIncoming" && connPendingId != null) {
        await acceptConnectionRequest(connPendingId);
        setConnState("connected");
        setConnPendingId(null);
      } else {
        await sendConnectionRequest(userId);
        const st = await getConnectionStatus(userId);
        setConnState(st.state);
        setConnPendingId(st.pendingRequestId);
      }
      setConnectionCount(String(await getConnectionCount(userId)));
    } catch {
      Alert.alert("Error", "Could not update your network connection.");
    } finally {
      setConnectBusy(false);
    }
  };

  const profile = useMemo<ProfileSummary>(
    () => ({
      name: fullName || userName,
      bio: bio || "No bio added yet.",
      link: `@${userName}`,
      posts,
      followers,
      following,
      connections: connectionCount,
      accountType,
      isVerified: personVerified,
      companyVerified: Boolean(companyDetail?.isVerified),
      avatarUrl: avatarUrl || "",
    }),
    [
      fullName,
      userName,
      bio,
      posts,
      followers,
      following,
      connectionCount,
      accountType,
      personVerified,
      companyDetail?.isVerified,
      avatarUrl,
    ],
  );

  const hasCompanyRecord = Boolean(companyDetail);

  const profileCoursesQ = useQuery({
    queryKey: ["profile-published-courses", userId, companyTab],
    queryFn: () => fetchPublishedCourses({ creatorUserId: userId, take: 50 }),
    enabled: Boolean(hasCompanyRecord && companyTab === "courses"),
  });

  const openCourseFromProfile = (courseId: number) => {
    navigation.dispatch(
      CommonActions.navigate({
        name: "Learning",
        params: { screen: "LearningCourseDetails", params: { courseId: String(courseId) } },
      }),
    );
  };

  const searchKey = contentSearch.trim().toLowerCase();
  const filteredFeedPosts = useMemo(
    () =>
      userPosts.filter((post) => {
        if (!searchKey) return true;
        return `${post.content ?? ""} ${post.id}`.toLowerCase().includes(searchKey);
      }),
    [userPosts, searchKey],
  );

  const companyFeedPosts = useMemo(
    () =>
      filteredFeedPosts.map((post) => {
        const repostMatch = (post.content || "").match(/^Repost from @([A-Za-z0-9._-]+):\s*/);
        const originalHandle = repostMatch?.[1];
        const cleanContent = repostMatch
          ? (post.content || "").replace(/^Repost from @[A-Za-z0-9._-]+:\s*/, "")
          : (post.content || "").replace(/^Repost:\s*/, "");
        return {
          ...post,
          isRepost: Boolean(repostMatch) || (post.content || "").startsWith("Repost:"),
          originalHandle,
          cleanContent,
        };
      }),
    [filteredFeedPosts],
  );
  const goManageBusinessProfile = () => {
    navigation.dispatch(
      CommonActions.navigate({
        name: "Profile",
        params: { screen: "BusinessProfile" },
      } as never),
    );
  };

  if (loading) {
    return <ScreenLoader label="Loading profile..." />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Profile</Text>
        <View style={styles.rightSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ProfileHero
          profile={profile}
          isFollowing={isFollowing}
          followState={!isOwnProfile ? followState : undefined}
          followBusy={followBusy}
          onPressFollow={handleFollowToggle}
          onPressMessage={() => setContactVisible(true)}
          onPressMore={() => setMenuVisible(true)}
          contactLabel="Contact"
          onPressPosts={() => Alert.alert("Posts", `${posts} total posts`)}
          onPressFollowers={() =>
            navigation.navigate("ProfilePeopleList", { userId, mode: "followers" })
          }
          onPressFollowing={() =>
            navigation.navigate("ProfilePeopleList", { userId, mode: "following" })
          }
          onPressConnections={() =>
            navigation.navigate("ProfilePeopleList", { userId, mode: "connections" })
          }
          secondaryCtaLabel={!isOwnProfile ? connectionCtaLabel : undefined}
          onPressSecondaryCta={!isOwnProfile ? () => void handleConnectionToggle() : undefined}
          secondaryCtaBusy={connectBusy}
          hideActions={isOwnProfile}
        />
        {companyDetail ? (
          <View style={styles.contactCard}>
            <Text style={styles.contactTitle}>Company</Text>
            <Text style={styles.contactMeta}>{companyDetail.companyName}</Text>
            {companyDetail.industry ? (
              <Text style={styles.contactMetaMuted}>Industry · {companyDetail.industry}</Text>
            ) : null}
            {companyDetail.country || companyDetail.location ? (
              <Text style={styles.contactMetaMuted}>
                {[companyDetail.country, companyDetail.location].filter(Boolean).join(" · ")}
              </Text>
            ) : null}
            {companyDetail.websiteUrl ? (
              <Pressable
                onPress={() =>
                  void Linking.openURL(
                    /^https?:\/\//i.test(companyDetail.websiteUrl!)
                      ? companyDetail.websiteUrl!
                      : `https://${companyDetail.websiteUrl}`,
                  )
                }
              >
                <Text style={styles.infoLink}>{companyDetail.websiteUrl.replace(/^https?:\/\//i, "")}</Text>
              </Pressable>
            ) : null}
            {companyDetail.registrationNumber ? (
              <Text style={styles.contactMetaMuted}>Reg. {companyDetail.registrationNumber}</Text>
            ) : null}
            {companyDetail.bio ? <Text style={styles.companyBio}>{companyDetail.bio}</Text> : null}
            <Text style={styles.contactMetaMuted}>
              {companyDetail.contactEmail || "No business email"} • {companyDetail.contactPhone || "No business phone"}
            </Text>
            <Pressable style={styles.contactBtn} onPress={() => setContactVisible(true)}>
              <Text style={styles.contactBtnText}>Contact</Text>
            </Pressable>
          </View>
        ) : null}
        {companyTeam.length > 0 ? (
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Team</Text>
            {companyTeam.map((m) => (
              <Pressable
                key={m.userId}
                style={styles.teamRow}
                onPress={() =>
                  navigation.navigate("UserProfile", {
                    userId: m.userId,
                    userName: m.userName,
                    fullName: m.fullName,
                    avatarUrl: m.profileImage ?? undefined,
                  })
                }
              >
                {m.profileImage ? (
                  <Image source={{ uri: m.profileImage }} style={styles.teamAvatar} />
                ) : (
                  <View style={[styles.teamAvatar, styles.teamAvatarPh]} />
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.teamName}>{m.fullName || m.userName}</Text>
                  <Text style={styles.teamMeta}>
                    {m.title ? `${m.title} · ` : ""}
                    {m.role}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}
        {mutualNames.length > 0 ? (
          <Pressable
            style={styles.infoCard}
            onPress={() => navigation.navigate("ProfilePeopleList", { userId, mode: "mutual" })}
          >
            <Text style={styles.infoTitle}>Shared connections</Text>
            <Text style={styles.infoBody}>
              {mutualNames.slice(0, 2).join(", ")}
              {mutualNames.length > 2 ? ` and ${mutualNames.length - 2} others` : ""}
            </Text>
            <Text style={styles.infoLink}>See all</Text>
          </Pressable>
        ) : null}
        {employment.length > 0 ? (
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Work</Text>
            {employment.slice(0, 3).map((item) => (
              <Text key={`${item.companyDetailId}-${item.role}`} style={styles.infoBody}>
                {item.title ? `${item.title} at ${item.companyName}` : `${item.role} at ${item.companyName}`}
              </Text>
            ))}
          </View>
        ) : null}
        {isOwnProfile && hasCompanyRecord ? (
          <Pressable style={styles.ownerPanel} onPress={goManageBusinessProfile}>
            <Text style={styles.ownerTitle}>Manage company & team</Text>
            <Text style={styles.ownerHint}>Open business profile to edit details, assign members, and verify your page.</Text>
            <Text style={styles.ownerBtnText}>Open →</Text>
          </Pressable>
        ) : null}
        {isOwnProfile && !hasCompanyRecord && accountType === 3 ? (
          <Pressable style={styles.ownerPanel} onPress={goManageBusinessProfile}>
            <Text style={styles.ownerTitle}>Set up company profile</Text>
            <Text style={styles.ownerHint}>Add your company details so visitors see your team and contact information.</Text>
            <Text style={styles.ownerBtnText}>Get started →</Text>
          </Pressable>
        ) : null}
        {userStories.length > 0 ? (
          <View style={styles.storySection}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyRail}>
              {userStories.map((story) => {
                const expired = new Date(story.expiration).getTime() <= Date.now();
                return (
                  <Pressable
                    key={String(story.id)}
                    style={styles.storyItem}
                    onPress={() => Alert.alert("Story", story.content || "Story")}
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
        {hasCompanyRecord ? (
          <View style={styles.companyTabs}>
            {(["feed", "products", "courses"] as const).map((tab) => (
              <Pressable key={tab} style={[styles.companyTab, companyTab === tab && styles.companyTabActive]} onPress={() => setCompanyTab(tab)}>
                <Text style={[styles.companyTabText, companyTab === tab && styles.companyTabTextActive]}>
                  {tab === "feed" ? "Feed" : tab === "products" ? "Products" : "Courses"}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <View style={styles.postsSection}>
          <Text style={styles.postsTitle}>
            {hasCompanyRecord ? (companyTab === "feed" ? "Company feed" : companyTab === "products" ? "Products" : "Courses") : "Posts"}
          </Text>
          {hasCompanyRecord && companyTab === "feed" ? (
            <View style={styles.searchWrap}>
              <Text style={styles.searchIcon}>⌕</Text>
              <TextInput
                value={contentSearch}
                onChangeText={setContentSearch}
                placeholder="Search posts in this feed"
                placeholderTextColor="#94A3B8"
                style={styles.searchInput}
              />
            </View>
          ) : null}
          {!hasCompanyRecord || companyTab === "feed" ? (
            companyFeedPosts.length === 0 ? (
              <Text style={styles.emptyText}>{searchKey ? "No feed posts match your search." : "No posts yet."}</Text>
            ) : (
              hasCompanyRecord ? (
                <View style={styles.feedList}>
                  {companyFeedPosts.map((post) => (
                    <Pressable key={String(post.id)} style={styles.feedCard} onPress={() => Alert.alert("Post", post.cleanContent || "Post")}>
                      {post.isRepost ? (
                        <Text style={styles.feedRepostMeta}>
                          {(post.userName || userName)} reposted {post.originalHandle ? `from @${post.originalHandle}` : "a post"}
                        </Text>
                      ) : null}
                      <View style={styles.feedHeaderRow}>
                        <View style={styles.feedAvatar} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.feedAuthor}>{post.userName || userName}</Text>
                          <Text style={styles.feedTime}>
                            {post.created ? new Date(post.created).toLocaleDateString() : "Now"}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.feedContent}>{post.cleanContent || "Company update"}</Text>
                      {post.mediaUrl && isVideoPost(post) ? (
                        <ProfileVideoMedia uri={post.mediaUrl} style={styles.feedMedia} />
                      ) : post.mediaUrl ? (
                        <Image source={{ uri: post.mediaUrl }} style={styles.feedMedia} />
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View style={styles.grid}>
                  {filteredFeedPosts.map((post, index) => (
                    <Pressable
                      key={String(post.id)}
                      style={[styles.tile, index % 3 !== 2 && styles.tileGap]}
                      onPress={() => Alert.alert("Post", post.content || "Image post")}
                    >
                      {isVideoPost(post) ? (
                        <ProfileVideoMedia uri={post.mediaUrl} style={styles.tileImage} />
                      ) : (
                        <Image source={{ uri: post.mediaUrl as string }} style={styles.tileImage} />
                      )}
                    </Pressable>
                  ))}
                </View>
              )
            )
          ) : null}
          {hasCompanyRecord && companyTab === "products" ? (
            <Text style={styles.emptyText}>
              No products published yet. Catalog listings will appear here when your store is connected.
            </Text>
          ) : null}
          {hasCompanyRecord && companyTab === "courses" ? (
            profileCoursesQ.isLoading ? (
              <Text style={styles.emptyText}>Loading courses…</Text>
            ) : profileCoursesQ.isError ? (
              <Text style={styles.emptyText}>Could not load courses.</Text>
            ) : (profileCoursesQ.data?.length ?? 0) === 0 ? (
              <Text style={styles.emptyText}>
                No public courses yet. Published learning content will show in this tab.
              </Text>
            ) : (
              <View style={styles.feedList}>
                {(profileCoursesQ.data ?? []).map((c) => (
                  <Pressable
                    key={c.id}
                    style={styles.feedCard}
                    onPress={() => openCourseFromProfile(c.id)}
                  >
                    <Text style={styles.feedContent}>{c.title}</Text>
                    <Text style={styles.feedTime}>
                      {c.lessonCount} lessons · {c.isFree ? "Free" : `$${c.price}`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )
          ) : null}
        </View>
      </ScrollView>
      <BusinessContactSheet
        visible={contactVisible}
        onClose={() => setContactVisible(false)}
        canCall={Boolean(companyDetail?.contactPhone?.trim())}
        canEmail={Boolean(companyDetail?.contactEmail?.trim())}
        canLocation={Boolean(companyDetail?.location?.trim() || companyDetail?.businessAddress?.trim())}
        onCall={async () => {
          const phone = companyDetail?.contactPhone?.trim();
          if (!phone) return;
          const url = `tel:${phone.replace(/\s+/g, "")}`;
          if (await Linking.canOpenURL(url)) await Linking.openURL(url);
        }}
        onEmail={async () => {
          const email = companyDetail?.contactEmail?.trim();
          if (!email) return;
          const url = `mailto:${email}`;
          if (await Linking.canOpenURL(url)) await Linking.openURL(url);
        }}
        onChat={() => {
          setContactVisible(false);
          const parentNav = navigation.getParent() as any;
          parentNav?.navigate("Home", {
            screen: "Chat",
            params: {
              chatId: String(userId),
              peerName: userName || fullName,
              peerAvatarUrl: avatarUrl,
            },
          });
        }}
        onGetLocation={async () => {
          const location = companyDetail?.location?.trim() || companyDetail?.businessAddress?.trim();
          if (!location) return;
          const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
          if (await Linking.canOpenURL(url)) await Linking.openURL(url);
        }}
      />
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={() => setMenuVisible(false)}>
        <Pressable style={styles.menuBackdrop} onPress={() => setMenuVisible(false)}>
          <Pressable style={styles.menuSheet} onPress={() => undefined}>
            <Text style={styles.menuTitle}>More options</Text>
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                void Share.share({
                  title: fullName || userName,
                  message: `@${userName} on Sigma — https://sigma.app/u/${encodeURIComponent(userName)}`,
                });
              }}
            >
              <Text style={styles.menuItemText}>Share profile</Text>
            </Pressable>
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                Alert.alert("Report user?", "Our team will review this report.", [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Report",
                    style: "destructive",
                    onPress: () =>
                      void reportUser(userId, "Inappropriate profile", "Reported from profile menu").then(() =>
                        Alert.alert("Thanks", "Report submitted."),
                      ),
                  },
                ]);
              }}
            >
              <Text style={styles.menuItemText}>Report user</Text>
            </Pressable>
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                Alert.alert("Mute this user?", "You can unmute from settings later.", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Mute", onPress: () => void muteUser(userId) },
                ]);
              }}
            >
              <Text style={styles.menuItemText}>Mute user</Text>
            </Pressable>
            <Pressable
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                Alert.alert("Block this user?", "You will unfollow and remove network ties.", [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Block",
                    style: "destructive",
                    onPress: () =>
                      void blockUser(userId).then(() => {
                        Alert.alert("Blocked");
                        navigation.goBack();
                      }),
                  },
                ]);
              }}
            >
              <Text style={styles.menuItemText}>Block user</Text>
            </Pressable>
            <Pressable style={styles.menuClose} onPress={() => setMenuVisible(false)}>
              <Text style={styles.menuCloseText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function isVideoPost(post: { mediaUrl?: string | null; postType?: number }): post is { mediaUrl: string; postType?: number } {
  return Boolean(post.mediaUrl && (post.postType === 3 || /\.(mp4|mov|webm|m3u8)(\?|$)/i.test(post.mediaUrl)));
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  topBar: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  back: { fontSize: 22, color: "#1A1C1C", fontWeight: "700" },
  title: { fontSize: 16, color: "#1A1C1C", fontWeight: "800" },
  rightSpacer: { width: 20 },
  content: { paddingVertical: 8, paddingBottom: 40 },
  storySection: {
    paddingTop: 8,
    paddingBottom: 4,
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
    borderColor: "#C2C8D0",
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
    fontSize: 12,
    color: "#3F4752",
    width: "100%",
    textAlign: "center",
  },
  storyLabelExpired: {
    color: "#6B7280",
  },
  postsSection: { paddingHorizontal: 16, paddingTop: 8 },
  contactCard: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DBEAFE",
    backgroundColor: "#EFF6FF",
    padding: 12,
    gap: 4,
  },
  contactTitle: { fontSize: 13, fontWeight: "800", color: "#1E3A8A" },
  contactMeta: { fontSize: 13, fontWeight: "700", color: "#0F172A" },
  contactMetaMuted: { fontSize: 12, color: "#475569" },
  contactBtn: {
    alignSelf: "flex-start",
    marginTop: 6,
    borderRadius: 8,
    backgroundColor: "#1D4ED8",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  contactBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  companyBio: { fontSize: 13, color: "#334155", lineHeight: 18, marginTop: 4 },
  infoCard: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    padding: 12,
    gap: 4,
  },
  infoTitle: { fontSize: 13, fontWeight: "800", color: "#0F172A" },
  infoBody: { fontSize: 13, color: "#334155" },
  infoLink: { fontSize: 12, fontWeight: "800", color: "#2563EB", marginTop: 6 },
  teamRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#F1F5F9" },
  teamAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#E2E8F0" },
  teamAvatarPh: { backgroundColor: "#CBD5E1" },
  teamName: { fontSize: 14, fontWeight: "700", color: "#0F172A" },
  teamMeta: { fontSize: 12, color: "#64748B", marginTop: 2 },
  ownerPanel: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#DBEAFE",
    backgroundColor: "#EFF6FF",
    padding: 12,
    gap: 8,
  },
  ownerTitle: { fontSize: 14, fontWeight: "800", color: "#1E3A8A" },
  ownerHint: { fontSize: 12, color: "#475569", lineHeight: 17 },
  ownerInput: {
    height: 40,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    color: "#0F172A",
    fontSize: 13,
  },
  ownerBtn: { alignSelf: "flex-start", backgroundColor: "#2563EB", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7 },
  ownerBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 8, backgroundColor: "#FFFFFF", padding: 8 },
  memberName: { fontSize: 13, fontWeight: "700", color: "#1E293B" },
  memberMeta: { fontSize: 11, color: "#475569", marginTop: 2 },
  delegateBtn: { borderRadius: 8, backgroundColor: "#E2E8F0", paddingHorizontal: 8, paddingVertical: 6 },
  delegateBtnText: { color: "#334155", fontSize: 11, fontWeight: "700" },
  companyTabs: { flexDirection: "row", gap: 8, marginHorizontal: 16, marginTop: 10 },
  companyTab: { flex: 1, borderRadius: 10, backgroundColor: "#EEF2F7", paddingVertical: 8, alignItems: "center" },
  companyTabActive: { backgroundColor: "#0F172A" },
  companyTabText: { color: "#334155", fontWeight: "700", fontSize: 12 },
  companyTabTextActive: { color: "#FFFFFF" },
  postsTitle: { fontSize: 18, fontWeight: "800", color: "#1A1C1C", marginBottom: 12 },
  searchWrap: {
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    gap: 6,
    marginBottom: 12,
  },
  searchIcon: { color: "#64748B", fontSize: 15, fontWeight: "700" },
  searchInput: { flex: 1, color: "#0F172A", fontSize: 13, paddingVertical: 0 },
  emptyText: { color: "#6B7280", fontSize: 14 },
  catalogList: { gap: 10 },
  catalogCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  catalogTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  catalogSubtitle: { fontSize: 12, color: "#475569" },
  catalogMeta: { fontSize: 12, fontWeight: "700", color: "#1D4ED8" },
  feedList: { gap: 12 },
  feedCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    padding: 12,
    gap: 8,
  },
  feedRepostMeta: { fontSize: 12, color: "#475569", fontWeight: "700" },
  feedHeaderRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  feedAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#CBD5E1" },
  feedAuthor: { fontSize: 13, fontWeight: "800", color: "#0F172A" },
  feedTime: { fontSize: 11, color: "#64748B", marginTop: 1 },
  feedContent: { fontSize: 13, color: "#1E293B", lineHeight: 19 },
  feedMedia: { width: "100%", aspectRatio: 16 / 9, borderRadius: 10, backgroundColor: "#E2E8F0" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    rowGap: 8,
  },
  tile: {
    width: "32%",
    aspectRatio: 1,
    borderRadius: 10,
    backgroundColor: "#E7E7E7",
    overflow: "hidden",
  },
  tileGap: { marginRight: "2%" },
  tileImage: { width: "100%", height: "100%" },
  menuBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.4)",
    justifyContent: "flex-end",
    padding: 16,
  },
  menuSheet: {
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    padding: 14,
    gap: 8,
  },
  menuTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginBottom: 4 },
  menuItem: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  menuItemText: { fontSize: 13, fontWeight: "700", color: "#1E293B" },
  menuClose: {
    marginTop: 4,
    borderRadius: 10,
    backgroundColor: "#0F172A",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  menuCloseText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
