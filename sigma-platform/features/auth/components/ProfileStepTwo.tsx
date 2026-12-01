import { Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { pickProfileImageFromCamera, pickProfileImageFromLibrary } from "../utils/profileImagePicker";

type Props = {
  profileImageUri: string | null;
  onProfileImageUriChange: (uri: string | null) => void;
};

export default function ProfileStepTwo({ profileImageUri, onProfileImageUriChange }: Props) {
  const handleCamera = async () => {
    const uri = await pickProfileImageFromCamera();
    if (uri) onProfileImageUriChange(uri);
  };

  const handleLibrary = async () => {
    const uri = await pickProfileImageFromLibrary();
    if (uri) onProfileImageUriChange(uri);
  };

  return (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>Add Profile Photo</Text>
        <Text style={styles.subtitle}>A good photo helps people recognize you.</Text>
      </View>

      <View style={styles.avatarWrap}>
        <Pressable style={styles.avatar} onPress={handleLibrary}>
          {profileImageUri ? (
            <Image source={{ uri: profileImageUri }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarIcon}>👤</Text>
          )}
        </Pressable>
        <Pressable style={styles.cameraBadge} onPress={handleCamera}>
          <Text style={styles.cameraIcon}>📷</Text>
        </Pressable>
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.optionButton} onPress={handleLibrary}>
          <Text style={styles.optionIcon}>🖼</Text>
          <Text style={styles.optionText}>Choose from Gallery</Text>
        </Pressable>
        <Pressable style={styles.optionButton} onPress={handleCamera}>
          <Text style={styles.optionIcon}>📸</Text>
          <Text style={styles.optionText}>Take Photo</Text>
        </Pressable>

        {profileImageUri && (
          <Pressable style={[styles.optionButton, styles.removeBtn]} onPress={() => onProfileImageUriChange(null)}>
            <Text style={[styles.optionText, styles.removeText]}>Remove Photo</Text>
          </Pressable>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", marginBottom: 32 },
  title: { fontSize: 32, fontWeight: "800", color: "#1A1C1C", marginBottom: 8, textAlign: "center" },
  subtitle: { fontSize: 14, color: "#3F4752" },
  avatarWrap: { alignSelf: "center", marginBottom: 32 },
  avatar: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "#F3F3F4",
    borderWidth: 4,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: { width: "100%", height: "100%" },
  avatarIcon: { fontSize: 80, color: "rgba(63,71,82,0.25)" },
  cameraBadge: {
    position: "absolute",
    bottom: 10,
    right: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#0061A3",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  cameraIcon: { fontSize: 20, color: "#FFFFFF" },
  actions: { gap: 12 },
  optionButton: {
    height: 56,
    borderRadius: 999,
    backgroundColor: "#E8E8E8",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  removeBtn: { backgroundColor: "transparent" },
  removeText: { color: "#DC2626" },
  optionIcon: { fontSize: 20, color: "#3F4752" },
  optionText: { fontSize: 16, fontWeight: "600", color: "#3F4752" },
});
