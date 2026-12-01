import { Platform } from "react-native";
import ApiClient from "../services/ApiClient";
import { AuthStorage } from "./AuthStorage";

/** Registers or refreshes the server-side session row for this install (best-effort). */
export async function registerDeviceSessionAfterAuth(): Promise<void> {
  try {
    const clientDeviceId = await AuthStorage.ensureClientDeviceId();
    const deviceLabel = [Platform.OS, Platform.Version != null ? String(Platform.Version) : ""].filter(Boolean).join(" ");
    const { data } = await ApiClient.post<{ sessionId: string; lastSeenUtc: string }>("/Sessions/me/register", {
      clientDeviceId,
      deviceLabel,
    });
    if (data?.sessionId) {
      await AuthStorage.saveCurrentSessionId(data.sessionId);
    }
  } catch (e) {
    console.warn("registerDeviceSessionAfterAuth: skipped", e);
  }
}
