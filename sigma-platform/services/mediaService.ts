import { Platform } from "react-native";
import ApiClient from "./ApiClient";
import { API_BASE_URL } from "../utils/CONSTANTS";

/** Relative to API base (`…/api/`). Full URL: `https://localhost:5001/api/RabbitMqMedia/process` */
export const MEDIA_UPLOAD_PATH = "/RabbitMqMedia/process";
/** Direct S3 upload path for flows that should not publish RabbitMQ media jobs. */
export const AWS_MEDIA_UPLOAD_PATH = "/AwsMedia/upload";

export function pickMime(fileName: string, mediaType: "image" | "video" = "image"): string {
  if (mediaType === "video") return "video/mp4";
  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "heic" || ext === "heif") return "image/jpeg";
  return "image/jpeg";
}

function mediaUploadUrl(folder: string): string {
  const base = API_BASE_URL.endsWith("/") ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
  return `${base}${MEDIA_UPLOAD_PATH}?folder=${encodeURIComponent(folder)}`;
}

function extractUploadedUrl(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;

  // Recursive search to find the first non-empty string with a URL-like key
  const findUrl = (obj: any): string | null => {
    if (!obj || typeof obj !== "object") return null;

    // Check current level
    const keys = ["s3Url", "url", "Url", "S3Url", "uri", "Uri"];
    for (const key of keys) {
      if (typeof obj[key] === "string" && obj[key].trim().length > 0) {
        return obj[key].trim();
      }
    }

    // Check nested objects
    for (const val of Object.values(obj)) {
      if (val && typeof val === "object") {
        const found = findUrl(val);
        if (found) return found;
      }
    }
    return null;
  };

  return findUrl(payload);
}

function safeFileNameForWeb(fileName: string): string {
  return fileName.includes(".") ? fileName : `upload_${Date.now()}.jpg`;
}

/**
 * Appends the `file` field for multipart uploads from a local URI.
 * On native, `fetch(uri).blob()` is often empty for `file://` / `content://`; then uses `{ uri, name, type }`.
 */
export async function appendLocalMediaAsMultipartFile(
  formData: FormData,
  localUri: string,
  fileName: string,
  mediaType: "image" | "video",
): Promise<void> {
  let uri = localUri;
  if (mediaType === "image" && Platform.OS !== "web") {
    try {
      const IM = await import("expo-image-manipulator");
      const out = await IM.manipulateAsync(
        uri,
        [{ resize: { width: 1920 } }],
        { compress: 0.85, format: IM.SaveFormat.JPEG },
      );
      uri = out.uri;
    } catch {
      /* keep original uri */
    }
  }

  const mime = pickMime(fileName, mediaType);
  if (Platform.OS === "web") {
    const responseFile = await fetch(localUri);
    const originalBlob = await responseFile.blob();
    if (originalBlob.size === 0) {
      throw new Error("File blob is empty.");
    }
    // Intentionally clear blob MIME type so multipart file part is sent without explicit Content-Type.
    const blobWithoutType = originalBlob.slice(0, originalBlob.size);
    formData.append("file", blobWithoutType, safeFileNameForWeb(fileName));
    return;
  }
  // Native (Android/iOS): pass URI object directly.
  // This is more reliable for `content://` and `ph://` URIs from real devices.
  formData.append("file", {
    uri,
    name: fileName,
    type: mime,
  } as any);
}

/** Uploads an image to `POST /api/AwsMedia/upload?folder=…` (returns `{ url }` / `{ Url }`). */
export async function uploadImageFromUri(
  localUri: string,
  fileName = "upload.jpg",
  folder = "profiles",
): Promise<string> {
  const formData = new FormData();

  if (Platform.OS === "web") {
    const responseFile = await fetch(localUri);
    const originalBlob = await responseFile.blob();
    if (originalBlob.size === 0) {
      throw new Error("File blob is empty.");
    }
    // Intentionally clear blob MIME type so multipart file part is sent without explicit Content-Type.
    const blobWithoutType = originalBlob.slice(0, originalBlob.size);
    formData.append("file", blobWithoutType, safeFileNameForWeb(fileName));
    // Use bare fetch on web so we avoid Authorization-triggered preflight for this public endpoint.
    const uploadResponse = await fetch(mediaUploadUrl(folder), {
      method: "POST",
      body: formData,
      // headers: { Accept: "application/json" },
    });
    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      throw new Error(`Media upload failed (${uploadResponse.status}): ${errorText}`);
    }
    const data = (await uploadResponse.json()) as unknown;
    const url = extractUploadedUrl(data);
    if (!url || typeof url !== "string") {
      throw new Error("Upload did not return a URL");
    }
    return url;
  }

  formData.append("file", {
    uri: localUri,
    name: fileName,
    type: pickMime(fileName, "image"),
  } as any);

  const response = await ApiClient.post<unknown>(mediaUploadUrl(folder), formData);
  const url = extractUploadedUrl(response.data);
  if (!url || typeof url !== "string") {
    throw new Error("Upload did not return a URL");
  }
  return url;
}

/** Uploads a video file to `POST /api/AwsMedia/upload?folder=…` (same contract as images). */
export async function uploadVideoFromUri(
  localUri: string,
  fileName = "lesson.mp4",
  folder = "courses",
): Promise<string> {
  const formData = new FormData();

  if (Platform.OS === "web") {
    const responseFile = await fetch(localUri);
    const originalBlob = await responseFile.blob();
    if (originalBlob.size === 0) {
      throw new Error("Video blob is empty.");
    }
    // Intentionally clear blob MIME type so multipart file part is sent without explicit Content-Type.
    const blobWithoutType = originalBlob.slice(0, originalBlob.size);
    formData.append("file", blobWithoutType, fileName.includes(".") ? fileName : `${fileName}.mp4`);
    // Use bare fetch on web so we avoid Authorization-triggered preflight for this public endpoint.
    const uploadResponse = await fetch(mediaUploadUrl(folder), {
      method: "POST",
      body: formData,
      headers: { Accept: "application/json" },
    });
    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      throw new Error(`Media upload failed (${uploadResponse.status}): ${errorText}`);
    }
    const data = (await uploadResponse.json()) as unknown;
    const url = extractUploadedUrl(data);
    if (!url || typeof url !== "string") {
      throw new Error("Upload did not return a URL");
    }
    return url;
  }

  formData.append("file", {
    uri: localUri,
    name: fileName.includes(".") ? fileName : `${fileName}.mp4`,
    type: pickMime(fileName, "video"),
  } as any);

  const response = await ApiClient.post<unknown>(mediaUploadUrl(folder), formData);
  const url = extractUploadedUrl(response.data);
  if (!url || typeof url !== "string") {
    throw new Error("Upload did not return a URL");
  }
  return url;
}
