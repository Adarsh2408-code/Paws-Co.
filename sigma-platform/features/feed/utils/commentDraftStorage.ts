import { Platform } from "react-native";

/** Keep drafts ephemeral — avoids stale compose state and storage churn. */
const TTL_MS = 2 * 60 * 60 * 1000;

const KEY_PREFIX = "sigma_comment_draft:";

type StoredDraft = { v: 1; text: string; savedAt: number };

function keyForPost(postId: string): string {
  return `${KEY_PREFIX}${postId}`;
}

function isExpired(savedAt: number): boolean {
  return Date.now() - savedAt > TTL_MS;
}

export async function loadCommentDraft(postId: string): Promise<string | null> {
  if (!postId) return null;
  const k = keyForPost(postId);
  try {
    let raw: string | null = null;
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      raw = localStorage.getItem(k);
    } else {
      const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
      raw = await AsyncStorage.getItem(k);
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraft;
    if (!parsed || parsed.v !== 1 || typeof parsed.text !== "string" || typeof parsed.savedAt !== "number") {
      await clearCommentDraft(postId);
      return null;
    }
    if (isExpired(parsed.savedAt)) {
      await clearCommentDraft(postId);
      return null;
    }
    return parsed.text;
  } catch (e) {
    console.warn("[commentDraftStorage] load", e);
    return null;
  }
}

/** Persists trimmed drafts only; empty string removes the key. */
export async function saveCommentDraft(postId: string, text: string): Promise<void> {
  if (!postId) return;
  const k = keyForPost(postId);
  const trimmed = text.trim();
  try {
    if (!trimmed) {
      await clearCommentDraft(postId);
      return;
    }
    const payload: StoredDraft = {
      v: 1,
      text: trimmed.slice(0, 4000),
      savedAt: Date.now(),
    };
    const raw = JSON.stringify(payload);
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.setItem(k, raw);
      return;
    }
    const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
    await AsyncStorage.setItem(k, raw);
  } catch (e) {
    console.warn("[commentDraftStorage] save", e);
  }
}

export async function clearCommentDraft(postId: string): Promise<void> {
  if (!postId) return;
  const k = keyForPost(postId);
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      localStorage.removeItem(k);
      return;
    }
    const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
    await AsyncStorage.removeItem(k);
  } catch (e) {
    console.warn("[commentDraftStorage] clear", e);
  }
}
