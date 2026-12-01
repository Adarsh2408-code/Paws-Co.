import { createDrafts, createOptions } from "../data/create.data";
import type { CreateDraft, CreateOption } from "../types/create.types";
import { getDraftPosts } from "../../feed/services/feedService";

export async function getCreateOptions(): Promise<CreateOption[]> {
  return Promise.resolve(createOptions);
}

export async function getCreateDrafts(): Promise<CreateDraft[]> {
  try {
    const posts = await getDraftPosts();
    if (posts.length === 0) return createDrafts;
    return posts.map((p) => ({
      id: p.id,
      title: p.caption.trim().slice(0, 56) || "Draft",
      subtitle: `${p.timeLabel} · Draft`,
    }));
  } catch {
    return createDrafts;
  }
}
