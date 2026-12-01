import { Alert, Platform } from "react-native";
import ApiClient from "../../../services/ApiClient";

/** ReportTargetType.Course = 6 (see backend ReportTargetType enum). */
export async function reportCourse(courseId: string, reason: string, details?: string): Promise<void> {
  await ApiClient.post("/Reports", {
    targetType: 6,
    targetId: String(courseId).trim(),
    reason: reason.trim(),
    details: details?.trim() ?? "",
    severity: 2,
  });
}

export function openReportCourseFlow(courseId: string, onSuccess?: () => void): void {
  const submit = (reason: string) => {
    void reportCourse(courseId, reason)
      .then(() => {
        Alert.alert("Thanks", "We received your report.");
        onSuccess?.();
      })
      .catch(() => Alert.alert("Error", "Could not submit report. Try again."));
  };
  Alert.alert("Report course", "Why are you reporting this?", [
    { text: "Spam or misleading", onPress: () => submit("Spam or misleading") },
    { text: "Inappropriate content", onPress: () => submit("Inappropriate content") },
    { text: "Other", onPress: () => submit("Other") },
    { text: "Cancel", style: "cancel" },
  ]);
}

/** ReportTargetType.Post = 2 (see backend ReportTargetType enum). */
export async function reportPost(postId: string, reason: string, details?: string): Promise<void> {
  await ApiClient.post("/Reports", {
    targetType: 2,
    targetId: String(postId).trim(),
    reason: reason.trim(),
    details: details?.trim() ?? "",
    severity: 2,
  });
}

/** Shows platform alerts to pick a reason, then submits the report. */
export function openReportPostFlow(postId: string, onSuccess?: () => void): void {
  const submit = (reason: string) => {
    void reportPost(postId, reason)
      .then(() => {
        Alert.alert("Thanks", "We received your report.");
        onSuccess?.();
      })
      .catch(() => Alert.alert("Error", "Could not submit report. Try again."));
  };

  if (Platform.OS === "web" && typeof window !== "undefined" && window.prompt) {
    const reason = window.prompt("Brief reason for reporting this post:");
    if (reason && reason.trim()) submit(reason.trim());
    return;
  }

  Alert.alert("Report post", "Why are you reporting this?", [
    { text: "Spam", onPress: () => submit("Spam") },
    { text: "Harassment or bullying", onPress: () => submit("Harassment or bullying") },
    { text: "Inappropriate content", onPress: () => submit("Inappropriate content") },
    {
      text: "More options…",
      onPress: () =>
        Alert.alert("Report post", "Additional categories", [
          { text: "Scam or fraud", onPress: () => submit("Scam or fraud") },
          { text: "Other", onPress: () => submit("Other") },
          { text: "Cancel", style: "cancel" },
        ]),
    },
    { text: "Cancel", style: "cancel" },
  ]);
}
