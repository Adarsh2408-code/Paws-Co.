import axios from "axios";
import { ActionSheetIOS, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useEffect, useState } from "react";
import { InlineLoader, useToast } from "../../shared/components";
import type { ProfileStackParamList } from "../../../navigation/types";
import { useAuth } from "../../../navigation/AuthContext";
import RestAuthService from "../../../services/RestAuthService";
import { uploadImageFromUri } from "../../../services/mediaService";
import { AuthStorage } from "../../../utils/AuthStorage";
import { useUpdateUserDetailsMeMutation } from "../../auth/hooks/useAuthMutation";
import {
  openProfileImageFileDialogSync,
  pickProfileImageFromCamera,
  pickProfileImageFromLibrary,
  runAfterUiDismiss,
} from "../../auth/utils/profileImagePicker";
import { mapApiUserToAuth } from "../../auth/utils/mapApiUserToAuth";
import DiamondAvatar from "../../shared/components/DiamondAvatar";

const USERNAME_REGEX = /^[a-zA-Z0-9._]+$/;

function readProfileImageUrl(me: Record<string, unknown>): string | null {
  const raw = me.profileImage ?? me.ProfileImage;
  if (raw == null || raw === "") return null;
  return String(raw);
}

export default function EditProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const { showToast } = useToast();
  const { setAuthState, token } = useAuth();
  const updateMutation = useUpdateUserDetailsMeMutation();

  const [loadingMe, setLoadingMe] = useState(true);
  const [displayName, setDisplayName] = useState("");
  const [userName, setUserName] = useState("");
  const [bio, setBio] = useState("");
  const [gender, setGender] = useState(1);
  const [planType, setPlanType] = useState(1);
  const [remoteImageUrl, setRemoteImageUrl] = useState<string | null>(null);
  const [localPreviewUri, setLocalPreviewUri] = useState<string | null>(null);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [linkedInUrl, setLinkedInUrl] = useState("");
  const [twitterUrl, setTwitterUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");

  const loadMe = useCallback(async () => {
    setLoadingMe(true);
    try {
      const me = (await RestAuthService.getCurrentUser()) as Record<string, unknown>;
      setDisplayName(String(me.fullName ?? me.FullName ?? ""));
      setUserName(String(me.userName ?? me.UserName ?? ""));
      setBio(String(me.bio ?? me.Bio ?? ""));
      setGender(typeof me.gender === "number" ? me.gender : typeof me.Gender === "number" ? (me.Gender as number) : 1);
      setPlanType(typeof me.planType === "number" ? me.planType : typeof me.PlanType === "number" ? (me.PlanType as number) : 1);
      setRemoteImageUrl(readProfileImageUrl(me));
      setLocalPreviewUri(null);
      setWebsiteUrl(me.websiteUrl != null ? String(me.websiteUrl) : "");
      setLinkedInUrl(me.linkedInUrl != null ? String(me.linkedInUrl) : "");
      setTwitterUrl(me.twitterUrl != null ? String(me.twitterUrl) : "");
      setInstagramUrl(me.instagramUrl != null ? String(me.instagramUrl) : "");
    } catch {
      showToast({ type: "error", message: "Could not load profile." });
    } finally {
      setLoadingMe(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  const previewUri = localPreviewUri ?? remoteImageUrl;

  const applyPickedUri = (uri: string | null) => {
    if (uri) setLocalPreviewUri(uri);
  };

  const removePhoto = () => {
    setLocalPreviewUri(null);
    setRemoteImageUrl(null);
  };

  const onChangePhoto = () => {
    const openCamera = () => {
      runAfterUiDismiss(() => {
        void (async () => {
          const uri = await pickProfileImageFromCamera();
          applyPickedUri(uri);
        })();
      });
    };
    const openLibrary = () => {
      runAfterUiDismiss(() => {
        void (async () => {
          const uri = await pickProfileImageFromLibrary();
          applyPickedUri(uri);
        })();
      });
    };

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ["Cancel", "Take photo", "Photo library", "Remove photo"],
          cancelButtonIndex: 0,
          destructiveButtonIndex: 3,
          title: "Profile photo",
        },
        (index) => {
          if (index === 1) openCamera();
          else if (index === 2) openLibrary();
          else if (index === 3) removePhoto();
        },
      );
      return;
    }

    Alert.alert("Profile photo", "Choose a source", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove photo", style: "destructive", onPress: removePhoto },
      { text: "Take photo", onPress: openCamera },
      { text: "Photo library", onPress: openLibrary },
    ]);
  };

  /** Web: real input.click() in the same gesture stack; expo-image-picker web uses synthetic clicks and browsers block them. */
  const onPressPhotoRow = () => {
    if (Platform.OS === "web") {
      openProfileImageFileDialogSync((uri) => {
        if (uri) setLocalPreviewUri(uri);
      });
      return;
    }
    onChangePhoto();
  };

  const onSave = async () => {
    const trimmedUserName = userName.trim();
    if (trimmedUserName.length < 3 || trimmedUserName.length > 16) {
      showToast({
        type: "error",
        message: "Username must be between 3 and 16 characters.",
      });
      return;
    }
    if (!USERNAME_REGEX.test(trimmedUserName)) {
      showToast({
        type: "error",
        message: "Username can only contain letters, numbers, dots (.), and underscores (_).",
      });
      return;
    }

    try {
      let profileImage: string | null = remoteImageUrl;
      if (localPreviewUri) {
        profileImage = await uploadImageFromUri(localPreviewUri, `profile-${Date.now()}.jpg`, "profiles");
      } else if (!remoteImageUrl && !localPreviewUri) {
        profileImage = null;
      }

      await updateMutation.mutateAsync({
        userId: null,
        userName: trimmedUserName,
        fullName: displayName.trim(),
        dateOfBirth: null,
        gender,
        country: null,
        location: null,
        ipAddress: null,
        bio: bio.trim(),
        title: null,
        planType,
        isActive: true,
        isBan: false,
        profileImage,
        websiteUrl: websiteUrl.trim() || null,
        linkedInUrl: linkedInUrl.trim() || null,
        twitterUrl: twitterUrl.trim() || null,
        instagramUrl: instagramUrl.trim() || null,
      });

      const fresh = await RestAuthService.getCurrentUser();
      const authUser = mapApiUserToAuth(fresh);
      await AuthStorage.saveUser(fresh);
      if (token) setAuthState(authUser, token);

      setLocalPreviewUri(null);
      setRemoteImageUrl(profileImage);
      showToast({ type: "success", message: "Profile updated." });
      navigation.goBack();
    } catch (err: unknown) {
      let message = "Could not save profile. Try again.";
      if (axios.isAxiosError(err)) {
        const data = err.response?.data as { title?: string; detail?: string; message?: string } | undefined;
        message = data?.detail || data?.message || data?.title || err.message || message;
      } else if (err instanceof Error) {
        message = err.message || message;
      }
      showToast({ type: "error", message: message.slice(0, 220) });
    }
  };

  const saving = updateMutation.isPending;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.icon}>←</Text>
        </Pressable>
        <Text style={styles.title}>Edit Profile</Text>
        <View style={{ width: 18 }} />
      </View>
      {loadingMe ? (
        <View style={styles.loaderWrap}>
          <InlineLoader color="#2563EB" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.photoRow}>
            <Pressable style={styles.photoHit} onPress={onPressPhotoRow} hitSlop={12}>
              <DiamondAvatar uri={previewUri} size={100} backgroundColor="#6366F1" />
              <Text style={styles.photoBtn}>Change profile photo</Text>
            </Pressable>
            {Platform.OS === "web" ? (
              <Pressable onPress={removePhoto} hitSlop={8}>
                <Text style={styles.removePhotoLink}>Remove photo</Text>
              </Pressable>
            ) : null}
          </View>

          <Text style={styles.label}>Username</Text>
          <TextInput value={userName} onChangeText={setUserName} style={styles.input} autoCapitalize="none" />

          <Text style={styles.label}>Display Name</Text>
          <TextInput value={displayName} onChangeText={setDisplayName} style={styles.input} />

          <Text style={styles.label}>Bio</Text>
          <TextInput value={bio} onChangeText={setBio} style={[styles.input, styles.bio]} multiline />

          <Text style={styles.label}>Website (https://…)</Text>
          <TextInput value={websiteUrl} onChangeText={setWebsiteUrl} style={styles.input} autoCapitalize="none" placeholder="https://example.com" />

          <Text style={styles.label}>LinkedIn</Text>
          <TextInput value={linkedInUrl} onChangeText={setLinkedInUrl} style={styles.input} autoCapitalize="none" placeholder="https://linkedin.com/in/…" />

          <Text style={styles.label}>X / Twitter</Text>
          <TextInput value={twitterUrl} onChangeText={setTwitterUrl} style={styles.input} autoCapitalize="none" placeholder="https://x.com/…" />

          <Text style={styles.label}>Instagram</Text>
          <TextInput value={instagramUrl} onChangeText={setInstagramUrl} style={styles.input} autoCapitalize="none" placeholder="https://instagram.com/…" />
        </ScrollView>
      )}
      <View style={styles.footer}>
        <Pressable disabled={saving || loadingMe} style={[styles.saveBtn, (saving || loadingMe) && styles.saveBtnDisabled]} onPress={() => void onSave()}>
          {saving ? <InlineLoader color="#FFFFFF" /> : <Text style={styles.saveText}>Save</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: { height: 56, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "#EEF2F7", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  icon: { fontSize: 22, color: "#0F172A" },
  title: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  loaderWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, gap: 8 },
  photoRow: { alignItems: "center", marginBottom: 16, gap: 10 },
  photoHit: { alignItems: "center", gap: 10 },
  photoBtn: { fontSize: 15, fontWeight: "700", color: "#2563EB" },
  removePhotoLink: { fontSize: 13, fontWeight: "600", color: "#DC2626" },
  label: { fontSize: 12, fontWeight: "700", color: "#64748B" },
  input: { minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", paddingHorizontal: 12, color: "#0F172A" },
  bio: { minHeight: 90, paddingTop: 10 },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: "#EEF2F7" },
  saveBtn: { borderRadius: 12, alignItems: "center", justifyContent: "center", minHeight: 48, backgroundColor: "#2563EB" },
  saveBtnDisabled: { opacity: 0.5 },
  saveText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
});
