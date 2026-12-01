import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import AppInput from "./AppInput";
import { pickProfileImageFromCamera, pickProfileImageFromLibrary } from "../utils/profileImagePicker";
import ImagePickerModal from "../../shared/components/ImagePickerModal";
import DiamondAvatar from "../../shared/components/DiamondAvatar";

type Props = {
  username: string;
  onUsernameChange: (value: string) => void;
  bio: string;
  onBioChange: (value: string) => void;
  profileImageUri: string | null;
  onProfileImageUriChange: (uri: string | null) => void;
  onPressBusinessSignup?: () => void;
};

export default function ProfileStepOne({
  username,
  onUsernameChange,
  bio,
  onBioChange,
  profileImageUri,
  onProfileImageUriChange,
  onPressBusinessSignup,
}: Props) {
  const [pickerVisible, setPickerVisible] = useState(false);

  const openCamera = async () => {
    const uri = await pickProfileImageFromCamera();
    if (uri) onProfileImageUriChange(uri);
  };

  const openLibrary = async () => {
    const uri = await pickProfileImageFromLibrary();
    if (uri) onProfileImageUriChange(uri);
  };

  return (
    <>
      <View style={styles.progressDots}>
        <View style={[styles.dot, styles.dotActive]} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>

      <View style={styles.headerBlock}>
        <Text style={styles.heading}>Create Profile</Text>
        <Text style={styles.subHeading}>Pick a unique username and tell the world about yourself.</Text>
      </View>

      <Pressable style={styles.avatarBlock} onPress={() => setPickerVisible(true)}>
        <DiamondAvatar uri={profileImageUri} size={96} backgroundColor="#6366F1" />
        <Text style={styles.avatarHint}>Tap to add photo (optional)</Text>
      </Pressable>

      <View style={styles.form}>
        <View style={styles.fieldBlock}>
          <Text style={styles.label}>USERNAME</Text>
          <AppInput placeholder="Enter username" value={username} onChangeText={onUsernameChange} style={styles.input} />
        </View>

        <View style={styles.fieldBlock}>
          <View style={styles.bioTopRow}>
            <Text style={styles.label}>SHORT BIO</Text>
            <Text style={styles.bioCount}>{bio.length}/150</Text>
          </View>
          <TextInput
            value={bio}
            onChangeText={(text) => onBioChange(text.slice(0, 150))}
            placeholder="Tell us about your creative journey..."
            placeholderTextColor="rgba(101, 100, 100, 0.7)"
            multiline
            numberOfLines={4}
            style={styles.bioInput}
            textAlignVertical="top"
          />
        </View>
        <View style={styles.businessLinkRow}>
          <Text style={styles.businessCopy}>Create linked business profile? </Text>
          <Pressable onPress={onPressBusinessSignup}>
            <Text style={styles.businessLink}>Continue as business</Text>
          </Pressable>
        </View>
      </View>

      <ImagePickerModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onSelectCamera={openCamera}
        onSelectLibrary={openLibrary}
        onRemove={profileImageUri ? () => onProfileImageUriChange(null) : undefined}
      />
    </>
  );
}

const styles = StyleSheet.create({
  avatarBlock: { alignItems: "center", marginBottom: 20, gap: 8 },
  avatarHint: { fontSize: 12, fontWeight: "600", color: "#64748B" },
  progressDots: { flexDirection: "row", justifyContent: "center", gap: 8, marginBottom: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#E8E8E8" },
  dotActive: { backgroundColor: "#0095F6" },
  headerBlock: { alignItems: "center", marginBottom: 24 },
  heading: { fontSize: 34, fontWeight: "800", color: "#1A1C1C", marginBottom: 8 },
  subHeading: { fontSize: 14, color: "#3F4752", textAlign: "center" },
  form: { gap: 18 },
  fieldBlock: { gap: 7 },
  label: { fontSize: 12, fontWeight: "800", letterSpacing: 1, color: "#3F4752" },
  input: { borderWidth: 0, backgroundColor: "#F3F3F4", borderRadius: 12, paddingVertical: 14 },
  bioTopRow: { flexDirection: "row", justifyContent: "space-between" },
  bioCount: { fontSize: 10, color: "#3F4752" },
  bioInput: {
    backgroundColor: "#F3F3F4",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 112,
    color: "#1A1C1C",
    fontSize: 15,
  },
  businessLinkRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", paddingTop: 2 },
  businessCopy: { color: "#3F4752", fontSize: 14, fontWeight: "500" },
  businessLink: { color: "#0061A3", fontSize: 14, fontWeight: "800" },
});
