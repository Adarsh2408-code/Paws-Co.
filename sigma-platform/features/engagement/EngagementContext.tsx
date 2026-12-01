import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { ContentType, EngagementComment, EngagementRecord } from "./types/engagement.types";
import { updatePostLikeCount } from "../feed/services/feedService";

type EngagementContextValue = {
  getRecord: (contentType: ContentType, contentId: string) => EngagementRecord;
  toggleLike: (contentType: ContentType, contentId: string) => void;
  addComment: (contentType: ContentType, contentId: string, text: string) => void;
};

const EngagementContext = createContext<EngagementContextValue | undefined>(undefined);

const initialRecords: EngagementRecord[] = [
  {
    contentType: "post",
    contentId: "post-1",
    likesCount: 1248,
    liked: false,
    comments: [
      { id: "c1", user: "elena_design", text: "The depth in this is incredible!", time: "2h", likes: "14", liked: false, repliesCount: 3 },
      {
        id: "c2",
        user: "marco_arch",
        text: "That concrete texture is so crisp. Sigma quality for sure.",
        time: "1h",
        likes: "6",
        liked: false,
        repliesCount: 1,
      },
    ],
  },
  {
    contentType: "reel",
    contentId: "reel-1",
    likesCount: 12400,
    liked: false,
    comments: [
      { id: "r1", user: "julian_m", text: "This reel pacing is great.", time: "4h", likes: "3", liked: false, repliesCount: 2 },
      { id: "r2", user: "studio.arch", text: "Love this design process cut.", time: "6h", likes: "1", liked: false, repliesCount: 0 },
    ],
  },
];

function keyFor(contentType: ContentType, contentId: string) {
  return `${contentType}:${contentId}`;
}

export function EngagementProvider({ children }: { children: ReactNode }) {
  const [recordsMap, setRecordsMap] = useState<Record<string, EngagementRecord>>(() =>
    Object.fromEntries(initialRecords.map((record) => [keyFor(record.contentType, record.contentId), record]))
  );

  const getRecord = (contentType: ContentType, contentId: string): EngagementRecord => {
    const key = keyFor(contentType, contentId);
    const existing = recordsMap[key];
    if (existing) return existing;
    return { contentType, contentId, likesCount: 0, liked: false, comments: [] };
  };

  const toggleLike = (contentType: ContentType, contentId: string) => {
    const key = keyFor(contentType, contentId);
    const current = recordsMap[key] ?? { contentType, contentId, likesCount: 0, liked: false, comments: [] };
    const nextLiked = !current.liked;

    // Optimistic Update
    setRecordsMap((prev) => {
      const p = prev[key] ?? { contentType, contentId, likesCount: 0, liked: false, comments: [] };
      return {
        ...prev,
        [key]: {
          ...p,
          liked: nextLiked,
          likesCount: Math.max(0, p.likesCount + (nextLiked ? 1 : -1)),
        },
      };
    });

    // Fire and forget (Backend Sync)
    if (contentType === "post" || contentType === "reel") {
      void updatePostLikeCount(contentId, nextLiked).catch((err: any) => {
        console.error("Failed to sync like count with backend:", err);
      });
    }
  };

  const addComment = (contentType: ContentType, contentId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setRecordsMap((prev) => {
      const key = keyFor(contentType, contentId);
      const current = prev[key] ?? { contentType, contentId, likesCount: 0, liked: false, comments: [] };
      const comment: EngagementComment = {
        id: `${Date.now()}`,
        user: "you",
        text: trimmed,
        time: "now",
        likes: "0",
        likesCount: 0,
        liked: false,
        repliesCount: 0,
      };
      return {
        ...prev,
        [key]: { ...current, comments: [comment, ...current.comments] },
      };
    });
  };

  const value = useMemo(() => ({ getRecord, toggleLike, addComment }), [recordsMap]);

  return <EngagementContext.Provider value={value}>{children}</EngagementContext.Provider>;
}

export function useEngagement() {
  const ctx = useContext(EngagementContext);
  if (!ctx) throw new Error("useEngagement must be used within EngagementProvider");
  return ctx;
}
