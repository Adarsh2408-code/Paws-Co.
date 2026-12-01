/** One segment in a user’s story (photo or clip) */
export type StorySlide = {
  id: string;
  uri: string;
  mediaType: "image" | "video";
};

export type Story = {
  id: string;
  postId?: string;
  authorUserId?: string;
  name: string;
  /** Thumbnail / first slide (image or video URI) */
  image: string;
  mediaType?: "image" | "video";
  content?: string;
  expiration?: string;
  viewersCount?: number;
  repliesCount?: number;
  isOwner?: boolean;
  hasViewed?: boolean;
  viewerDetails?: Array<{ userId: string; userName: string; profileImage?: string | null }>;
  replyDetails?: Array<{ userId: string; userName: string; message: string; createdAt: string; profileImage?: string | null }>;
  /** True until the user publishes their first story; ring opens add flow instead of viewer */
  pendingAdd?: boolean;
  /** Multiple segments; when absent, `image` + `mediaType` are a single slide */
  slides?: StorySlide[];
};

export type PostImageRatio = "square" | "fourByFive" | "sixteenByNine" | "nineBySixteen";

export type PostMediaItem = {
  url: string;
  mediaType: "image" | "video";
  thumbnailUrl?: string | null;
};

export type Post = {
  id: string;
  /** ASP.NET Identity user id of author — for ownership / delete */
  authorUserId?: string;
  username: string;
  avatar: string;
  image: string;
  /** Carousel / multi-media; when absent, use `image` + `mediaType` */
  mediaItems?: PostMediaItem[];
  likes: string;
  caption: string;
  hashtags?: string;
  location?: string;
  commentsLabel: string;
  timeLabel: string;
  imageRatio?: PostImageRatio;
  mediaType?: "image" | "video";
  feedKind?: "post" | "reel";
  /** Server-side count of non-removed comments */
  commentCount?: number;
  /** Server-side like count */
  likesCount?: number;
  /** Server-side share count (when available) */
  sharesCount?: number;
  /** Server-side repost count (when available) */
  repostsCount?: number;
  /** Unique views (when API exposes) */
  viewCount?: number;
  /** Backend post type enum */
  postType?: number;
  /** When post promotes a course (PostType.Course) */
  courseSummary?: {
    id: number;
    title: string;
    thumbnailUrl?: string | null;
    isFree: boolean;
    price: number;
  };
};

export type Comment = {
  id: string;
  user: string;
  text: string;
  avatar?: string;
  liked?: boolean;
  likes?: string;
  time: string;
};

export type ShareContact = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  online?: boolean;
  selected?: boolean;
};

export type Conversation = {
  id: string;
  username: string;
  displayName: string;
  lastMessage: string;
  time: string;
  online?: boolean;
  inboxType?: "primary" | "sales" | "support";
  conversationKind?: "direct" | "group";
  roomId?: string;
  memberIds?: string[];
  /** For opening Chat with the correct title/avatar when available */
  peerAvatarUrl?: string;
};

export type ChatMessageType = "received" | "sent" | "imageCard" | "locationCard";

export type ChatMessage = {
  id: string;
  type: ChatMessageType;
  text?: string;
  image?: string;
  status?: "sent" | "delivered" | "seen" | "failed";
  mediaType?: "image" | "video";
};

export type StartConversationContact = {
  id: string;
  name: string;
  username: string;
  online?: boolean;
  selectable?: boolean;
};

export type GroupContact = {
  id: string;
  name: string;
  username: string;
  online?: boolean;
};

export type ChatInfoAction = {
  id: string;
  label: string;
  icon: string;
};

export type ChatInfoTab = {
  id: string;
  label: string;
  active?: boolean;
};

export type ChatInfoMediaItem = {
  id: string;
  image: string;
  moreCount?: number;
};

export type ChatInfoProduct = {
  id: string;
  name: string;
  price: string;
  image: string;
};

export type ChatInfoLinkItem = {
  id: string;
  title: string;
  meta: string;
};

export type ChatInfoOptionItem = {
  id: string;
  label: string;
  icon: string;
};

export type ChatInfoDangerItem = {
  id: string;
  label: string;
  icon: string;
};

export type ChatInfoProfile = {
  chatId: string;
  name: string;
  username: string;
  status: string;
  location: string;
  avatar: string;
  mediaCountLabel: string;
  linksCountLabel: string;
  actions: ChatInfoAction[];
  tabs: ChatInfoTab[];
  media: ChatInfoMediaItem[];
  products: ChatInfoProduct[];
  links: ChatInfoLinkItem[];
  options: ChatInfoOptionItem[];
  danger: ChatInfoDangerItem[];
};
