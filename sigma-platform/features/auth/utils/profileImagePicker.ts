import * as ImagePicker from "expo-image-picker";
import type { ImagePickerOptions } from "expo-image-picker";
import { Platform } from "react-native";

const squareImagePickerOptions: ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.85,
};

/**
 * Web: open the OS file dialog in the same synchronous turn as the tap.
 * Programmatic MouseEvent (used inside expo-image-picker web) is not a trusted gesture,
 * so the dialog never opens — we use a real input.click() instead.
 */
export function openProfileImageFileDialogSync(onPicked: (uri: string | null) => void): void {
  if (typeof document === "undefined") return;
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.style.display = "none";
  input.onchange = () => {
    const file = input.files?.[0];
    try {
      if (!file) {
        onPicked(null);
        return;
      }
      onPicked(URL.createObjectURL(file));
    } finally {
      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
    }
  };
  document.body.appendChild(input);
  input.click();
}

export async function pickProfileImageFromLibrary(options?: ImagePickerOptions): Promise<string | null> {
  if (Platform.OS === "web") {
    return new Promise((resolve) => {
      openProfileImageFileDialogSync(resolve);
    });
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync(options ?? squareImagePickerOptions);
  if (result.canceled || !result.assets[0]?.uri) return null;
  return result.assets[0].uri;
}

export async function pickProfileImageFromCamera(options?: ImagePickerOptions): Promise<string | null> {
  if (Platform.OS === "web") {
    return new Promise((resolve) => {
      if (typeof document === "undefined") {
        resolve(null);
        return;
      }
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.setAttribute("capture", "environment");
      input.style.display = "none";
      input.onchange = () => {
        const file = input.files?.[0];
        try {
          if (!file) {
            resolve(null);
            return;
          }
          resolve(URL.createObjectURL(file));
        } finally {
          if (input.parentNode) {
            input.parentNode.removeChild(input);
          }
        }
      };
      document.body.appendChild(input);
      input.click();
    });
  }

  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    return null;
  }
  const result = await ImagePicker.launchCameraAsync(options ?? squareImagePickerOptions);
  if (result.canceled || !result.assets[0]?.uri) return null;
  return result.assets[0].uri;
}

/** After Alert / ActionSheet on Android (and lightly on iOS), picker must run on next frame. */
export function runAfterUiDismiss(fn: () => void): void {
  const delay = Platform.OS === "android" ? 400 : Platform.OS === "ios" ? 100 : 0;
  setTimeout(fn, delay);
}
