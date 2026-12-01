import { useEffect, useState } from "react";
import { getProfileBootstrap } from "../services/profileService";
import { getSavedPosts } from "../../feed/services/savedPostService";
import type { ProfileScreenModel, ProfileSummary } from "../types/profile.types";
import { useAuth } from "../../../navigation/AuthContext";
import ApiClient from "../../../services/ApiClient";
import { getConnectionCount } from "../../social/services/socialApi";

type BackendPost = {
  id: number;
  content?: string;
  mediaUrl?: string | null;
  postType?: number;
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

export function useProfileScreenData() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileSummary | null>(null);
  const [screenModel, setScreenModel] = useState<ProfileScreenModel | null>(null);
  const [userPosts, setUserPosts] = useState<BackendPost[]>([]);
  const [userStories, setUserStories] = useState<BackendStory[]>([]);
  const [savedPosts, setSavedPosts] = useState<BackendPost[]>([]);

  useEffect(() => {
    void (async () => {
      const { summary: apiSummary, screenModel: model } = await getProfileBootstrap();
      const typedUser = (user ?? {}) as any;
      const userId = typedUser.id ? String(typedUser.id) : "";

      let followers = apiSummary.followers;
      let following = apiSummary.following;
      let connections = apiSummary.connections ?? "0";
      let postsCount = apiSummary.posts;
      let postsList: BackendPost[] = [];
      let storiesList: BackendStory[] = [];

      if (userId) {
        try {
          const [followersRes, followingRes, connRes, postsRes, storiesRes, savedRes] = await Promise.all([
            ApiClient.get<number>(`/Follows/${userId}/followers/count`),
            ApiClient.get<number>(`/Follows/${userId}/following/count`),
            getConnectionCount(userId).catch(() => 0),
            ApiClient.get<BackendPost[]>(`/Posts`, { params: { userId } }),
            ApiClient.get<BackendStory[]>(`/Stories`, { params: { activeOnly: true } }),
            getSavedPosts(),
          ]);
          followers = String(followersRes.data ?? 0);
          following = String(followingRes.data ?? 0);
          connections = String(connRes ?? 0);
          const loadedPosts = Array.isArray(postsRes.data) ? postsRes.data : [];
          postsList = loadedPosts.filter(
            (post) => post.postType !== 4 && typeof post.mediaUrl === "string" && post.mediaUrl.length > 0,
          );
          postsCount = String(postsList.length);

          const loadedSaved = Array.isArray(savedRes) ? savedRes : [];
          const mappedSaved: BackendPost[] = loadedSaved
            .map((s) => s.savedPost)
            .filter((p): p is NonNullable<typeof p> => !!p);
          setSavedPosts(mappedSaved);

          const storyPostIds = new Set(
            loadedPosts
              .filter((post) => post.postType === 4)
              .map((post) => Number(post.id))
              .filter((id) => Number.isFinite(id)),
          );

          const loadedStories = Array.isArray(storiesRes.data) ? storiesRes.data : [];
          const userIdNormalized = String(userId).toLowerCase();
          storiesList = loadedStories
            .filter((story) => {
              const byAuthor = String(story.authorUserId).toLowerCase() === userIdNormalized;
              const byPost = storyPostIds.has(Number(story.postId));
              const isActive = new Date(story.expiration).getTime() > Date.now();
              return (byAuthor || byPost) && isActive && typeof story.mediaUrl === "string" && story.mediaUrl.length > 0;
            })
            .sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime());
        } catch {
          // Keep fallback counters when API is unavailable.
        }
      }

      const resolvedProfile: ProfileSummary = {
        name: apiSummary.name || typedUser.fullName || typedUser.name || "",
        bio: apiSummary.bio || typedUser.bio || "No bio added yet.",
        accountType: apiSummary.accountType ?? (typeof typedUser.accountType === "number" ? typedUser.accountType : undefined),
        isVerified: apiSummary.isVerified ?? Boolean(typedUser.isVerified),
        companyVerified: apiSummary.companyVerified,
        link: apiSummary.link,
        posts: postsCount,
        followers,
        following,
        connections,
        avatarUrl: apiSummary.avatarUrl || typedUser.profileImage || typedUser.avatarUrl || "",
        websiteUrl: apiSummary.websiteUrl ?? (typedUser.websiteUrl != null ? String(typedUser.websiteUrl) : undefined),
        linkedInUrl: apiSummary.linkedInUrl ?? (typedUser.linkedInUrl != null ? String(typedUser.linkedInUrl) : undefined),
        twitterUrl: apiSummary.twitterUrl ?? (typedUser.twitterUrl != null ? String(typedUser.twitterUrl) : undefined),
        instagramUrl: apiSummary.instagramUrl ?? (typedUser.instagramUrl != null ? String(typedUser.instagramUrl) : undefined),
      };

      setProfile(resolvedProfile);
      setScreenModel(model);
      setUserPosts(postsList);
      setUserStories(storiesList);
    })();
  }, [user]);

  return { profile, screenModel, userPosts, userStories, savedPosts, ready: Boolean(profile && screenModel) };
}
