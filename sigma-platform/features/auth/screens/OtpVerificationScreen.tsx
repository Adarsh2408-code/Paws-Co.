import React, { useEffect, useMemo, useRef, useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { AuthStackParamList } from "../../../navigation/types";
import {
  useVerifyOtpMutation,
  useRegisterMutation,
  useUpdateUserDetailsMeMutation,
  useSendOtpMutation,
  useRegisterEjabberdMutation,
  useLoginMutation
} from "../hooks/useAuthMutation";
import { useAuth } from "../../../navigation/AuthContext";
import RestAuthService from "../../../services/RestAuthService";
import { uploadImageFromUri } from "../../../services/mediaService";
import { mapApiUserToAuth } from "../utils/mapApiUserToAuth";
import { AuthStorage } from "../../../utils/AuthStorage";
import { registerDeviceSessionAfterAuth } from "../../../utils/deviceSessionRegistration";
import type { CompanyDetailUpsert } from "../types/auth.types";
import { mapAuthErrorMessage } from "../utils/authErrorMessages";

function mapEnterpriseCompanyPayload(input: {
  userName: string;
  bio?: string | null;
  planType: number;
  businessProfile: {
    businessName: string;
    legalEntityName: string;
    businessEmail: string;
    businessPhone: string;
    website: string;
    registrationNumber: string;
    taxId: string;
    industry: string;
    businessCountry: string;
    businessCity: string;
    businessAddress: string;
    contactPersonName: string;
    contactPersonRole: string;
    complianceAccepted: boolean;
  };
}): CompanyDetailUpsert {
  const b = input.businessProfile;
  const contactNotes = [b.contactPersonName.trim(), b.contactPersonRole.trim()].filter(Boolean).join(" - ");
  return {
    userName: input.userName.trim(),
    companyName: b.businessName.trim(),
    legalName: b.legalEntityName.trim() || undefined,
    registrationNumber: [b.registrationNumber.trim(), b.taxId.trim()].filter(Boolean).join(" | ") || undefined,
    industry: b.industry.trim() || undefined,
    country: b.businessCountry.trim() || undefined,
    location: [b.businessCity.trim(), b.businessCountry.trim()].filter(Boolean).join(", ") || undefined,
    businessAddress: b.businessAddress.trim() || undefined,
    contactEmail: b.businessEmail.trim() || undefined,
    contactPhone: b.businessPhone.trim() || undefined,
    websiteUrl: b.website.trim() || undefined,
    bio: [(input.bio ?? "").trim(), contactNotes ? `Contact: ${contactNotes}` : ""].filter(Boolean).join(" | "),
    planType: input.planType,
    isVerified: false,
    isActive: true,
    isBan: false,
    businessType: 6,
  };
}

export default function OtpVerificationScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const route = useRoute<RouteProp<AuthStackParamList, "OtpVerification">>();
  const registerData = route.params?.registerData;
  const profileDraft = registerData?.profileDraft;
  const { setAuthState } = useAuth();

  // Safety check for missing navigation params (common on web reloads)
  useEffect(() => {
    if (!registerData) {
      navigation.navigate("Signup");
    }
  }, [registerData, navigation]);

  if (!registerData) {
    return null;
  }

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(0);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [statusText, setStatusText] = useState<string | null>("OTP sent");
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const verifyOtpMutation = useVerifyOtpMutation();
  const registerMutation = useRegisterMutation({ autoUpdate: false });
  const loginMutation = useLoginMutation({ autoUpdate: false });
  const updateDetailsMutation = useUpdateUserDetailsMeMutation();
  const sendOtpMutation = useSendOtpMutation();
  const registerEjabberdMutation = useRegisterEjabberdMutation();

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const timeLabel = useMemo(() => {
    const min = Math.floor(secondsLeft / 60);
    const sec = secondsLeft % 60;
    return `${min}:${sec.toString().padStart(2, "0")}`;
  }, [secondsLeft]);

  const onOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      const pastedOtp = value.slice(0, 6).split("");
      const newOtp = [...otp];
      pastedOtp.forEach((char, i) => {
        if (index + i < 6) newOtp[index + i] = char;
      });
      setOtp(newOtp);
      const nextIdx = Math.min(index + pastedOtp.length, 5);
      inputRefs.current[nextIdx]?.focus();
      return;
    }
    const next = [...otp];
    next[index] = value;
    setOtp(next);
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = () => {
    sendOtpMutation.mutate(
      { email: registerData.email },
      {
        onSuccess: () => {
          setSecondsLeft(30);
          setStatusText("OTP sent");
        },
        onError: (err: any) => {
          setStatusText(err.response?.data?.message || "Failed to resend code");
        }
      }
    );
  };

  const handleVerify = async () => {
    const code = otp.join("");
    if (code.length < 6) {
      setStatusText("Please enter the 6-digit OTP.");
      return;
    }

    try {
      // 1. Verify OTP
      try {
        await verifyOtpMutation.mutateAsync({
          email: registerData.email,
          code: code
        });
      } catch (error: any) {
        setStatusText(mapAuthErrorMessage(error, "Invalid or expired OTP."));
        return;
      }

      //add artifical delay
      await new Promise(resolve => setTimeout(resolve, 300));

      // 2. Register User (200 OK expected)
      try {
        await registerMutation.mutateAsync({
          email: registerData.email,
          password: registerData.password,
          username: registerData.email
        });
      } catch (error: any) {
        setStatusText(mapAuthErrorMessage(error, "Account creation failed after OTP verification."));
        return;
      }



      // 3. Auto Login using Login API
      let loginResult: { accessToken: string };
      try {
        loginResult = await loginMutation.mutateAsync({
          email: registerData.email,
          password: registerData.password
        });
      } catch (error: any) {
        setStatusText(mapAuthErrorMessage(error, "Login failed after verification. Please try again."));
        return;
      }

      // Brief delay to ensure token is picked up by ApiClient interceptor
      await new Promise(resolve => setTimeout(resolve, 500));

      // 4. Save User Details
      let profileImageUrl: string | null = null;
      if (profileDraft?.profileImageUri) {
        profileImageUrl = await uploadImageFromUri(profileDraft.profileImageUri, `profile-${Date.now()}.jpg`, "profiles");
      }

      try {
        await updateDetailsMutation.mutateAsync({
          userId: null,
          userName: profileDraft?.userName || registerData.email,
          fullName: registerData.fullName,
          dateOfBirth: null,
          gender: 1,
          country: profileDraft?.businessProfile?.businessCountry?.trim() || null,
          location:
            profileDraft?.businessProfile?.businessCity?.trim() && profileDraft?.businessProfile?.businessCountry?.trim()
              ? `${profileDraft.businessProfile.businessCity.trim()}, ${profileDraft.businessProfile.businessCountry.trim()}`
              : null,
          ipAddress: null,
          bio: profileDraft?.bio ?? null,
          title: profileDraft?.businessProfile?.businessName?.trim() || null,
          planType: profileDraft?.planType ?? 1,
          isActive: true,
          isBan: false,
          profileImage: profileImageUrl,
        });
      } catch (error: any) {
        setStatusText(mapAuthErrorMessage(error, "Profile setup failed. Please retry."));
        return;
      }

      if (profileDraft?.interestKeys && profileDraft.interestKeys.length > 0) {
        try {
          await RestAuthService.putUserInterestsMe(profileDraft.interestKeys);
        } catch {
          // Non-fatal: user can pick interests later; continue sign-in flow
        }
      }

      if (profileDraft?.planType === 4 && profileDraft.businessProfile) {
        try {
          await RestAuthService.upsertCompanyDetailMe(
            mapEnterpriseCompanyPayload({
              userName: profileDraft.userName || registerData.email,
              bio: profileDraft.bio,
              planType: profileDraft.planType,
              businessProfile: profileDraft.businessProfile,
            }),
          );
        } catch (error: any) {
          setStatusText(mapAuthErrorMessage(error, "Business profile setup failed. Please retry."));
          return;
        }
      }
      const user = await RestAuthService.getCurrentUser();

      //5. Register on Ejabberd Server for Chat
      try {
        await registerEjabberdMutation.mutateAsync({
          username: String(user.profileId),
          password: String(user.profileId)
        });
      } catch {



        const user = await RestAuthService.getCurrentUser();
        const authUser = mapApiUserToAuth(user);
        await AuthStorage.saveUser(user);
        setAuthState(authUser, loginResult.accessToken);
        void registerDeviceSessionAfterAuth();
      }

      // Finalize auth state and continue into app
      try {
        const freshUser = await RestAuthService.getCurrentUser();
        const authUser = mapApiUserToAuth(freshUser);
        await AuthStorage.saveUser(freshUser);
        setAuthState(authUser, loginResult.accessToken);
        void registerDeviceSessionAfterAuth();
        return;
      } catch (profileError) {
        setAuthState({
          id: "",
          email: registerData.email,
          userName: registerData.email,
          fullName: registerData.fullName
        } as any, loginResult.accessToken);
        void registerDeviceSessionAfterAuth();
        return;
      }

    } catch (err: any) {
      setStatusText(mapAuthErrorMessage(err, "Verification failed. Please try again."));
    }
  };

  const isProcessing =
    verifyOtpMutation.isPending ||
    registerMutation.isPending ||
    loginMutation.isPending ||
    updateDetailsMutation.isPending ||
    registerEjabberdMutation.isPending;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={styles.glowTop} />
        <View style={styles.glowBottom} />

        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
              <Text style={styles.backIcon}>←</Text>
            </Pressable>
            <Text style={styles.brand}>Sigma</Text>
            <Pressable onPress={() => navigation.navigate("Login")}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>

          <View style={styles.mainContent}>
            <View style={styles.iconCircle}>
              <LinearGradient
                colors={["#0061A3", "#0095F6"]}
                style={styles.iconGradient}
              >
                <Text style={styles.icon}>✉</Text>
              </LinearGradient>
            </View>

            <View style={styles.textStack}>
              <Text style={styles.title}>Verify it's you</Text>
              <Text style={styles.subtitle}>
                We've sent a 6-digit verification code to
                {"\n"}
                <Text style={styles.emailText}>{registerData.email}</Text>
              </Text>
            </View>

            <View style={styles.otpContainer}>
              {otp.map((digit, index) => (
                <View
                  key={index}
                  style={[
                    styles.otpBox,
                    focusedIndex === index && styles.otpBoxFocused,
                    digit !== "" && styles.otpBoxFilled
                  ]}
                >
                  <TextInput
                    ref={(ref) => { inputRefs.current[index] = ref; }}
                    value={digit}
                    onChangeText={(v) => onOtpChange(index, v)}
                    onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
                    onFocus={() => setFocusedIndex(index)}
                    onBlur={() => setFocusedIndex(null)}
                    maxLength={1}
                    keyboardType="number-pad"
                    style={styles.otpInput}
                    selectionColor="#0061A3"
                    textContentType="oneTimeCode"
                  />
                </View>
              ))}
            </View>

            <View style={styles.footerActions}>
              <Pressable
                onPress={handleVerify}
                style={styles.primaryPress}
                disabled={isProcessing}
              >
                <LinearGradient
                  colors={["#0061A3", "#0095F6"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryButton}
                >
                  {isProcessing ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.primaryText}>Verify and Continue</Text>
                  )}
                </LinearGradient>
              </Pressable>

              <View style={styles.resendRow}>
                {statusText ? <Text style={styles.statusText}>{statusText}</Text> : null}
                {secondsLeft > 0 ? (
                  <Text style={styles.timerText}>
                    Resend code in <Text style={styles.timerBold}>{timeLabel}</Text>
                  </Text>
                ) : (
                  <Pressable
                    onPress={handleResend}
                    disabled={sendOtpMutation.isPending || secondsLeft > 0}
                  >
                    {sendOtpMutation.isPending ? (
                      <ActivityIndicator size="small" color="#0061A3" />
                    ) : (
                      <Text style={styles.resendLink}>Resend Code</Text>
                    )}
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          <Pressable style={styles.helpBadge}>
            <Image
              source={{ uri: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop" }}
              style={styles.helpAvatar}
            />
            <View style={styles.helpMeta}>
              <Text style={styles.helpTitle}>Having trouble?</Text>
              <Text style={styles.helpSubtitle}>Contact Sigma Support</Text>
            </View>
            <Text style={styles.helpChevron}>›</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  container: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  glowTop: { position: "absolute", top: -100, left: -80, width: 300, height: 300, borderRadius: 150, backgroundColor: "rgba(0, 97, 163, 0.05)" },
  glowBottom: { position: "absolute", bottom: -120, right: -100, width: 350, height: 350, borderRadius: 175, backgroundColor: "rgba(255, 183, 133, 0.1)" },

  header: { height: 60, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  backButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginLeft: -10 },
  backIcon: { fontSize: 24, color: "#1A1C1C", fontWeight: "300" },
  brand: { fontSize: 24, fontWeight: "900", color: "#1A1C1C", letterSpacing: -0.5 },
  cancelText: { fontSize: 14, color: "#64748B", fontWeight: "600" },

  mainContent: { flex: 1, paddingTop: 40, alignItems: "center" },
  iconCircle: { width: 88, height: 88, borderRadius: 44, padding: 4, backgroundColor: "#F1F5F9", marginBottom: 32 },
  iconGradient: { flex: 1, borderRadius: 40, alignItems: "center", justifyContent: "center", boxShadow: "0px 8px 15px rgba(0, 97, 163, 0.3)", elevation: 6 },
  icon: { fontSize: 36, color: "#FFFFFF" },

  textStack: { alignItems: "center", marginBottom: 40 },
  title: { fontSize: 28, fontWeight: "800", color: "#0F172A", marginBottom: 12 },
  subtitle: { fontSize: 16, color: "#64748B", textAlign: "center", lineHeight: 24 },
  emailText: { color: "#0F172A", fontWeight: "700" },

  otpContainer: { flexDirection: "row", gap: 12, marginBottom: 56, width: "100%", justifyContent: "center" },
  otpBox: { width: 52, height: 68, borderRadius: 16, backgroundColor: "#F8FAFC", borderWidth: 1.5, borderColor: "#E2E8F0", justifyContent: "center", alignItems: "center" },
  otpBoxFocused: { borderColor: "#0061A3", backgroundColor: "#FFFFFF", boxShadow: "0px 0px 12px rgba(0, 97, 163, 0.15)", elevation: 3 },
  otpBoxFilled: { borderColor: "#CBD5E1", backgroundColor: "#FFFFFF" },
  otpInput: { width: "100%", height: "100%", textAlign: "center", fontSize: 28, fontWeight: "800", color: "#0F172A" },

  footerActions: { width: "100%", gap: 24 },
  primaryPress: { borderRadius: 16, overflow: "hidden", boxShadow: "0px 10px 20px rgba(0, 97, 163, 0.2)", elevation: 8 },
  primaryButton: { height: 56, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800", letterSpacing: 0.5 },

  resendRow: { alignItems: "center" },
  statusText: { fontSize: 13, color: "#2563EB", marginBottom: 8, fontWeight: "700" },
  timerText: { fontSize: 14, color: "#64748B" },
  timerBold: { color: "#0F172A", fontWeight: "700" },
  resendLink: { fontSize: 14, fontWeight: "700", color: "#0061A3" },

  helpBadge: { marginTop: 60, alignSelf: "center", flexDirection: "row", alignItems: "center", padding: 10, paddingRight: 16, borderRadius: 100, backgroundColor: "#F1F5F9", gap: 12 },
  helpAvatar: { width: 36, height: 36, borderRadius: 18 },
  helpMeta: { flex: 1 },
  helpTitle: { fontSize: 12, fontWeight: "700", color: "#0F172A" },
  helpSubtitle: { fontSize: 11, color: "#64748B", marginTop: 1 },
  helpChevron: { fontSize: 20, color: "#94A3B8" },
});
