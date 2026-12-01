import type { Comment } from "../types/feed.types";

export const postDetails = {
  username: "alex_vignette",
  location: "Berlin, Germany",
  likes: "1,248 likes",
  caption: "Exploring new textures in brutalist architecture.",
  hashTag: "#SigmaPrint",
  timeStamp: "2 HOURS AGO",
  mediaUrl: "https://images.unsplash.com/photo-1536895058696-a69b1c7ba34f?q=80&w=1400&auto=format&fit=crop",
};

export const postCommentsPreview: Comment[] = [
  { id: "c1", user: "elena_design", text: "The depth in this is incredible!", time: "2h" },
  { id: "c2", user: "marco_arch", text: "That concrete texture is so crisp. Sigma quality for sure.", time: "1h" },
];
