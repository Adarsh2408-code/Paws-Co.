export type ContentType = "post" | "reel";

export type EngagementComment = {
  id: string;
  user: string;
  text: string;
  time: string;
  likes?: string;
  /** Aggregate like count from API (optimistic updates use this too) */
  likesCount?: number;
  liked?: boolean;
  repliesCount?: number;
};

export type EngagementRecord = {
  contentType: ContentType;
  contentId: string;
  likesCount: number;
  liked: boolean;
  comments: EngagementComment[];
};
