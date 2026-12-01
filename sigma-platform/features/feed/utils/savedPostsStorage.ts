import { Platform } from "react-native";

const KEY = "sigma_saved_post_ids";

export async function savePostIdLocally(postId: string): Promise<void> {
  try {
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(KEY);
      const arr: string[] = raw ? JSON.parse(raw) : [];
      if (!arr.includes(postId)) {
        arr.unshift(postId);
        localStorage.setItem(KEY, JSON.stringify(arr.slice(0, 500)));
      }
      return;
    }
    const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
    const raw = await AsyncStorage.getItem(KEY);
    const arr: string[] = raw ? JSON.parse(raw) : [];
    if (!arr.includes(postId)) {
      arr.unshift(postId);
      await AsyncStorage.setItem(KEY, JSON.stringify(arr.slice(0, 500)));
    }
  } catch (e) {
    console.warn("[savedPostsStorage]", e);
  }
}
