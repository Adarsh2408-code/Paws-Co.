import { Alert, Platform } from "react-native";

/** Native Alert + Modal timing is flaky; web Alert.alert often does nothing for multi-button dialogs. */
export function confirmDestructive(
  title: string,
  message: string,
  onConfirm: () => void | Promise<void>,
  options?: { confirmLabel?: string },
): void {
  const confirmLabel = options?.confirmLabel ?? "Delete";

  if (Platform.OS === "web" && typeof window !== "undefined") {
    const ok = window.confirm(`${title}\n\n${message}`);
    if (ok) void Promise.resolve(onConfirm()).catch(() => window.alert("Something went wrong. Try again."));
    return;
  }

  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    {
      text: confirmLabel,
      style: "destructive",
      onPress: () => void Promise.resolve(onConfirm()).catch(() => {
        Alert.alert("Error", "Something went wrong. Try again.");
      }),
    },
  ]);
}
