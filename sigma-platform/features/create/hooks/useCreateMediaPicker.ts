import * as ImagePicker from "expo-image-picker";
import type { CreateKind, MediaSourceKind, SelectedMedia } from "../types/create.types";



function launchOptions(intent: CreateKind): ImagePicker.ImagePickerOptions {
  switch (intent) {
    case "reel":
      return {
        allowsEditing: false,
        quality: 0.9,
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        videoMaxDuration: 60,
      };
    case "story":
      return {
        allowsEditing: true,
        quality: 0.9,
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        videoMaxDuration: 60,
      };
    case "post":
    case "product":
    case "course":
    case "service":
    default:
      return {
        allowsEditing: false,
        quality: 0.9,
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        videoMaxDuration: 120,
      };
  }
}

export async function pickCreateMedia(intent: CreateKind, source: MediaSourceKind): Promise<SelectedMedia | null> {
  const requestPermission =
    source === "camera" ? ImagePicker.requestCameraPermissionsAsync : ImagePicker.requestMediaLibraryPermissionsAsync;
  const permission = await requestPermission();
  if (!permission.granted) {
    throw new Error("permission-denied");
  }

  const launch = source === "camera" ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await launch(launchOptions(intent));

  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];

  return {
    uri: asset.uri,
    mediaType: asset.type === "video" ? "video" : "image",
    source,
    width: asset.width,
    height: asset.height,
  };
}
