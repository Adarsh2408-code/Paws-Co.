import ApiClient from "../../../services/ApiClient";
import { reels } from "../data/reels.data";
import type { ReelItem } from "../types/reels.types";

type BackendPost = {
  id: number;
  userId: string;
  userName?: string;
  content: string;
  mediaUrl?: string | null;
  postType: number;
  created: string;
  commentCount?: number;
  likesCount?: number;
  shareCount?: number;
  repostCount?: number;
  userProfileImage?: string | null;
};

export async function getReels(): Promise<ReelItem[]> {
  try {
    const response = await ApiClient.get<BackendPost[]>("/Posts", { params: { postType: 3 } });
    const items = Array.isArray(response.data) ? response.data : [];
    const mapped = items
      .filter((p) => p.postType === 3 && !!p.mediaUrl)
      .map((p) => mapBackendPostToReel(p));

    return mapped.length > 0 ? mapped : reels;
  } catch {
    return reels;
  }
}

function mapBackendPostToReel(post: BackendPost): ReelItem {
  const media = post.mediaUrl || "https://via.placeholder.com/720x1280.png?text=Reel";
  const user = post.userName || `user_${post.userId.slice(0, 6)}`;
  const cc = typeof post.commentCount === "number" ? post.commentCount : 0;
  const lc = typeof post.likesCount === "number" ? post.likesCount : 0;
  const sc = typeof post.shareCount === "number" ? post.shareCount : 0;
  const rc = typeof post.repostCount === "number" ? post.repostCount : 0;
  const avatar = post.userProfileImage || "https://via.placeholder.com/96x96.png?text=U";
  return {
    id: String(post.id),
    authorUserId: post.userId,
    username: user.startsWith("@") ? user : `@${user}`,
    avatar,
    media,
    caption: post.content || "New reel",
    likes: String(lc),
    likesCount: lc,
    comments: String(cc),
    shares: String(sc),
    sharesCount: sc,
    repostsCount: rc,
    audioLabel: "Original audio",
    albumArt: media,
    commentCount: cc,
  };
}
