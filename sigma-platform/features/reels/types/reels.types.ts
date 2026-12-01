export type ReelItem = {
  id: string;
  /** ASP.NET Identity user id of author */
  authorUserId?: string;
  username: string;
  avatar: string;
  media: string;
  caption: string;
  likes: string;
  comments: string;
  shares: string;
  audioLabel: string;
  albumArt: string;
  /** Server-side comment count */
  commentCount?: number;
  /** Server-side like count */
  likesCount?: number;
  /** Server-side share count */
  sharesCount?: number;
  /** Server-side repost count */
  repostsCount?: number;
};
