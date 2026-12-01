import { LinearGradient } from "expo-linear-gradient";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import AppInput from "../components/AppInput";
import { InlineLoader, useToast } from "../../shared/components";
import type { AuthStackParamList } from "../../../navigation/types";
import RestAuthService from "../../../services/RestAuthService";
import { getApiErrorMessage } from "../utils/authErrorMessages";

export default function ResetPasswordScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const route = useRoute<RouteProp<AuthStackParamList, "ResetPassword">>();
  const email = route.params?.email?.trim() ?? "";
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const canSubmit =
    email.length > 0 &&
    code.trim().length >= 6 &&
    newPassword.length >= 6 &&
    newPassword === confirm;

  const onSubmit = async () => {
    if (!canSubmit) {
      showToast({ type: "error", message: "Check the code and matching passwords (min. 6 characters)." });
      return;
    }
    setSubmitting(true);
    try {
      await RestAuthService.resetPasswordWithOtp(email, code.trim(), newPassword);
      showToast({ type: "success", message: "Password updated. You can sign in." });
      navigation.navigate("Login");
    } catch (e: unknown) {
      showToast({ type: "error", message: getApiErrorMessage(e, "Could not reset password.") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.glowRight} />
      <View style={styles.glowLeft} />
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <Text style={styles.brand}>CURATOR</Text>
        <View style={styles.spacer} />
      </View>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Reset password</Text>
        <Text style={styles.subtitle}>
          Enter the verification code sent to {email || "your email"} and choose a new password.
        </Text>
        <View style={styles.form}>
          <AppInput value={code} onChangeText={setCode} placeholder="6-digit code" keyboardType="number-pad" autoCapitalize="none" />
          <AppInput value={newPassword} onChangeText={setNewPassword} placeholder="New password" secureTextEntry autoCapitalize="none" />
          <AppInput value={confirm} onChangeText={setConfirm} placeholder="Confirm new password" secureTextEntry autoCapitalize="none" />
          <Pressable
            disabled={!canSubmit || submitting}
            style={[styles.submitPress, (!canSubmit || submitting) && styles.submitDisabled]}
            onPress={() => void onSubmit()}
          >
            <LinearGradient colors={["#0061A3", "#0095F6"]} style={styles.submitButton}>
              {submitting ? <InlineLoader color="#FFFFFF" /> : <Text style={styles.submitText}>Update password</Text>}
            </LinearGradient>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F9F9F9" },
  glowRight: { position: "absolute", top: 180, right: -120, width: 320, height: 320, borderRadius: 160, backgroundColor: "rgba(209, 228, 255, 0.45)" },
  glowLeft: { position: "absolute", bottom: 120, left: -120, width: 320, height: 320, borderRadius: 160, backgroundColor: "rgba(255, 220, 198, 0.25)" },
  topBar: { height: 64, paddingHorizontal: 24, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(255, 255, 255, 0.8)" },
  backButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  backIcon: { fontSize: 22, color: "#52525B" },
  brand: { fontSize: 20, fontWeight: "800", letterSpacing: -0.4, color: "#18181B" },
  spacer: { width: 40 },
  container: { flexGrow: 1, alignItems: "center", paddingHorizontal: 24, paddingTop: 26, paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: "800", color: "#1A1C1C", letterSpacing: -0.6, marginBottom: 10 },
  subtitle: { maxWidth: 320, textAlign: "center", fontSize: 14, lineHeight: 21, color: "#3F4752", marginBottom: 22 },
  form: { width: "100%", maxWidth: 360, gap: 12 },
  submitPress: { borderRadius: 12, overflow: "hidden", marginTop: 8 },
  submitButton: { paddingVertical: 15, alignItems: "center" },
  submitText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  submitDisabled: { opacity: 0.5 },
});
