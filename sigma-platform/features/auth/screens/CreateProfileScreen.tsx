import { LinearGradient } from "expo-linear-gradient";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ProfileStepOne from "../components/ProfileStepOne";
import ProfileStepThree from "../components/ProfileStepThree";
import { useProfileSetup } from "../hooks/useProfileSetup";
import { useUpdateUserDetailsMeMutation, useRegisterEjabberdMutation, useSendOtpMutation } from "../hooks/useAuthMutation";
import { useToast } from "../../shared/components";
import { useAuth } from "../../../navigation/AuthContext";
import RestAuthService from "../../../services/RestAuthService";
import { uploadImageFromUri } from "../../../services/mediaService";
import { AuthStorage } from "../../../utils/AuthStorage";
import { registerDeviceSessionAfterAuth } from "../../../utils/deviceSessionRegistration";
import { mapApiUserToAuth } from "../utils/mapApiUserToAuth";
import type { AuthStackParamList } from "../../../navigation/types";
import { mapAuthErrorMessage } from "../utils/authErrorMessages";

const USERNAME_REGEX = /^[a-zA-Z0-9._]+$/;

export default function CreateProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const route = useRoute<RouteProp<AuthStackParamList, "CreateProfile">>();
  const { setAuthState } = useAuth();
  const { showToast } = useToast();
  const {
    username,
    setUsername,
    bio,
    setBio,
    profileImageUri,
    setProfileImageUri,
  } = useProfileSetup();
  const updateDetailsMutation = useUpdateUserDetailsMeMutation();
  const sendOtpMutation = useSendOtpMutation();
  const [validationError, setValidationError] = useState<string | null>(null);
  const registerEjabberdMutation = useRegisterEjabberdMutation();
  const [setupStep, setSetupStep] = useState<1 | 2>(1);
  const [interests, setInterests] = useState<string[]>([]);

  const onBack = () => {
    if (setupStep === 2) {
      setSetupStep(1);
      setValidationError(null);
      return;
    }
    navigation.goBack();
  };

  const toggleInterest = (name: string) => {
    setInterests((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
  };

  const validateStepOne = (): boolean => {
    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3 || trimmedUsername.length > 16) {
      setValidationError("Username must be between 3 and 16 characters.");
      return false;
    }
    if (!USERNAME_REGEX.test(trimmedUsername)) {
      setValidationError("Username can only contain letters, numbers, dots (.), and underscores (_).");
      return false;
    }
    if (bio.trim().length === 0) {
      setValidationError("Please add a short bio.");
      return false;
    }
    return true;
  };

  const onContinue = async () => {
    if (setupStep === 1) {
      if (!validateStepOne()) return;
      setValidationError(null);
      setSetupStep(2);
      return;
    }

    if (interests.length < 3) {
      setValidationError("Select at least 3 interests.");
      return;
    }
    setValidationError(null);

    try {
      const planType = 1;
      if (route.params.preAuth && route.params.registerData) {
        await sendOtpMutation.mutateAsync({ email: route.params.registerData.email });
        navigation.navigate("OtpVerification", {
          registerData: {
            ...route.params.registerData,
            profileDraft: {
              userName: username.trim(),
              bio: bio.trim(),
              planType,
              profileImageUri,
              interestKeys: interests,
            },
          },
        });
        return;
      }

      let profileImageUrl: string | null = null;
      if (profileImageUri) {
        profileImageUrl = await uploadImageFromUri(profileImageUri, `profile-${Date.now()}.jpg`, "profiles");
      }

      await updateDetailsMutation.mutateAsync({
        userId: null,
        userName: username.trim(),
        fullName: route.params.fullName,
        dateOfBirth: null,
        gender: 1,
        location: null,
        ipAddress: null,
        bio: bio.trim(),
        title: null,
        country: null,
        planType,
        isActive: true,
        isBan: false,
        profileImage: profileImageUrl,
      });

      await RestAuthService.putUserInterestsMe(interests);

      try {
        const user = await RestAuthService.getCurrentUser();
        await registerEjabberdMutation.mutateAsync({
          username: String(user.profileId),
          password: String(user.profileId),
        });
        const fresh = await RestAuthService.getCurrentUser();
        const authUser = mapApiUserToAuth(fresh);
        await AuthStorage.saveUser(fresh);
        setAuthState(authUser, route.params.accessToken ?? "");
        void registerDeviceSessionAfterAuth();
      } catch {
        const user = await RestAuthService.getCurrentUser();
        const authUser = mapApiUserToAuth(user);
        await AuthStorage.saveUser(user);
        setAuthState(authUser, route.params.accessToken ?? "");
        void registerDeviceSessionAfterAuth();
      }

      showToast({ type: "success", message: "Profile complete." });
    } catch (error: any) {
      setValidationError(mapAuthErrorMessage(error, "Failed to save profile. Please try again."));
    }
  };

  const busy =
    updateDetailsMutation.isPending || sendOtpMutation.isPending || registerEjabberdMutation.isPending;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <Pressable onPress={onBack} style={styles.backButton}>
            <Text style={styles.backIcon}>←</Text>
          </Pressable>
          <Text style={styles.stepText}>{setupStep === 1 ? "Profile setup" : "Interests"}</Text>
        </View>
        <View style={[styles.topCenter, { pointerEvents: "none" }]}>
          <Text style={styles.brand}>{setupStep === 1 ? "Set Up Profile" : "Personalize feed"}</Text>
        </View>
        <View style={styles.spacer} />
      </View>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {setupStep === 1 ? (
          <ProfileStepOne
            username={username}
            onUsernameChange={setUsername}
            bio={bio}
            onBioChange={setBio}
            profileImageUri={profileImageUri}
            onProfileImageUriChange={setProfileImageUri}
            onPressBusinessSignup={() =>
              navigation.navigate("BusinessCreateProfile", {
                accessToken: route.params.accessToken,
                email: route.params.email,
                fullName: route.params.fullName,
                preAuth: route.params.preAuth,
                registerData: route.params.registerData,
              })
            }
          />
        ) : (
          <ProfileStepThree interests={interests} onToggle={toggleInterest} />
        )}
      </ScrollView>
      <View style={styles.bottomActionWrap}>
        {validationError ? <Text style={styles.errorText}>{validationError}</Text> : null}
        <Pressable style={styles.continuePress} onPress={onContinue} disabled={busy}>
          <LinearGradient colors={["#1D4ED8", "#60A5FA"]} style={styles.continueButton}>
            <Text style={styles.continueText}>{setupStep === 1 ? "Continue" : "Finish"}</Text>
            <Text style={styles.continueArrow}>→</Text>
          </LinearGradient>
        </Pressable>
        {busy ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="small" color="#1D4ED8" />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  container: { flexGrow: 1, width: "100%", maxWidth: 420, alignSelf: "center", paddingHorizontal: 24, paddingTop: 24, paddingBottom: 130 },
  topBar: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, backgroundColor: "rgba(255, 255, 255, 0.8)" },
  topLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepText: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  backButton: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  backIcon: { color: "#1D4ED8", fontSize: 24 },
  topCenter: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  brand: { fontSize: 20, fontWeight: "700", color: "#0F172A" },
  spacer: { width: 40 },
  bottomActionWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    ...Platform.select({
      web: { boxShadow: "0px -4px 12px rgba(26, 28, 28, 0.08)" },
      default: {
        shadowColor: "#1A1C1C",
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -4 },
      },
    }),
    elevation: 8,
  },
  continuePress: { borderRadius: 8, overflow: "hidden" },
  continueButton: { height: 48, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 },
  continueText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1.4 },
  continueArrow: { color: "#FFFFFF", fontSize: 20, fontWeight: "700" },
  errorText: { color: "#DC2626", fontSize: 12, fontWeight: "700", textAlign: "center", marginBottom: 8 },
  loaderWrap: { paddingTop: 8, alignItems: "center" },
});
