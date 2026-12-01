import type { Comment } from "../types/feed.types";

export const commentsThread: Comment[] = [
  {
    id: "t1",
    user: "julian_m",
    text: "The shadow play in the third frame is absolutely breathtaking. Incredible eye for detail.",
    time: "4h",
    likes: "12 likes",
  },
  {
    id: "t2",
    user: "studio.arch",
    text: "The textures feel so tactile. Which lens did you use for these?",
    time: "6h",
    likes: "4 likes",
    liked: true,
  },
];
