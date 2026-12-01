import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import AppInput from "../components/AppInput";
import { InlineLoader, useToast } from "../../shared/components";
import type { AuthStackParamList } from "../../../navigation/types";
import RestAuthService from "../../../services/RestAuthService";
import { getApiErrorMessage } from "../utils/authErrorMessages";

export default function ForgotPasswordScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { showToast } = useToast();
  const emailInvalid = email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const canSubmit = email.trim().length > 0 && !emailInvalid;

  const onSubmit = async () => {
    if (!canSubmit) {
      setError("Please enter a valid email.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await RestAuthService.forgotPassword(email.trim());
      showToast({ type: "success", message: "Check your email for a verification code." });
      navigation.navigate("ResetPassword", { email: email.trim() });
    } catch (e: unknown) {
      setError(getApiErrorMessage(e, "Could not start reset. Try again."));
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.glowRight} />
      <View style={styles.glowLeft} />
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}><Text style={styles.backIcon}>←</Text></Pressable>
        <Text style={styles.brand}>CURATOR</Text>
        <View style={styles.spacer} />
      </View>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.iconWrap}><Text style={styles.icon}>↺</Text></View>
        <Text style={styles.title}>Forgot Password?</Text>
        <Text style={styles.subtitle}>Enter your email and we&apos;ll send a verification code to reset your password.</Text>
        <View style={styles.form}>
          <AppInput value={email} onChangeText={setEmail} placeholder="Email" keyboardType="email-address" autoCapitalize="none" style={emailInvalid ? styles.inputError : undefined} />
          {emailInvalid || error ? <Text style={styles.errorText}>{emailInvalid ? "Invalid email format." : error}</Text> : null}
          <Pressable disabled={!canSubmit || submitting} style={[styles.submitPress, (!canSubmit || submitting) && styles.submitDisabled]} onPress={() => void onSubmit()}><LinearGradient colors={["#0061A3", "#0095F6"]} style={styles.submitButton}>{submitting ? <InlineLoader color="#FFFFFF" /> : <Text style={styles.submitText}>Send code</Text>}</LinearGradient></Pressable>
        </View>
        <View style={styles.dividerRow}><View style={styles.dividerLine} /><Text style={styles.dividerText}>OR</Text><View style={styles.dividerLine} /></View>
        <View style={styles.footerActions}>
          <Pressable onPress={() => navigation.navigate("Signup")}><Text style={styles.createAccount}>Create New Account</Text></Pressable>
          <Pressable onPress={() => navigation.navigate("Login")} style={styles.backToLoginRow}><Text style={styles.backToLoginIcon}>‹</Text><Text style={styles.backToLoginText}>Back to Login</Text></Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F9F9F9" }, glowRight: { position: "absolute", top: 180, right: -120, width: 320, height: 320, borderRadius: 160, backgroundColor: "rgba(209, 228, 255, 0.45)" }, glowLeft: { position: "absolute", bottom: 120, left: -120, width: 320, height: 320, borderRadius: 160, backgroundColor: "rgba(255, 220, 198, 0.25)" },
  topBar: { height: 64, paddingHorizontal: 24, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(255, 255, 255, 0.8)" }, backButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" }, backIcon: { fontSize: 22, color: "#52525B" }, brand: { fontSize: 20, fontWeight: "800", letterSpacing: -0.4, color: "#18181B" }, spacer: { width: 40 },
  container: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, paddingTop: 26, paddingBottom: 48 }, iconWrap: { marginBottom: 22, width: 88, height: 88, borderRadius: 44, backgroundColor: "#F3F3F4", alignItems: "center", justifyContent: "center" }, icon: { fontSize: 40, color: "#0061A3", fontWeight: "300" }, title: { fontSize: 34, fontWeight: "800", color: "#1A1C1C", letterSpacing: -0.8, marginBottom: 10 },
  subtitle: { maxWidth: 300, textAlign: "center", fontSize: 14, lineHeight: 21, color: "#3F4752", marginBottom: 26 }, form: { width: "100%", maxWidth: 360, gap: 12 }, submitPress: { borderRadius: 12, overflow: "hidden" }, submitButton: { paddingVertical: 15, alignItems: "center" }, submitText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  submitDisabled: { opacity: 0.5 }, inputError: { borderColor: "#DC2626", borderWidth: 1 }, errorText: { color: "#DC2626", fontSize: 12, fontWeight: "600", marginTop: -6 },
  dividerRow: { width: "100%", maxWidth: 360, flexDirection: "row", alignItems: "center", gap: 14, marginVertical: 28 }, dividerLine: { flex: 1, height: 1, backgroundColor: "rgba(191, 199, 212, 0.5)" }, dividerText: { fontSize: 10, fontWeight: "800", letterSpacing: 1.6, color: "#3F4752" },
  footerActions: { alignItems: "center", gap: 20 }, createAccount: { color: "#0061A3", fontWeight: "800", fontSize: 14 }, backToLoginRow: { flexDirection: "row", alignItems: "center", gap: 4 }, backToLoginIcon: { color: "#3F4752", fontSize: 18 }, backToLoginText: { color: "#3F4752", fontSize: 14, fontWeight: "700" },
});
