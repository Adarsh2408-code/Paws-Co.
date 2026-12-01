import React, { useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Image, Pressable, ScrollView, StyleSheet, Text, View, Alert, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppInput from "../components/AppInput";
import AuthBrandHeader from "../components/AuthBrandHeader";
import type { AuthStackParamList } from "../../../navigation/types";

export default function SignupScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState(false);


  const emailInvalid = email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const passwordInvalid = password.length > 0 && password.length < 8;
  const passwordsMatch = password === confirmPassword;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const passwordRuleScore = [hasUpper, hasLower, hasNumber, hasSpecial, !passwordInvalid].filter(Boolean).length;
  const passwordStrengthLabel =
    password.length === 0
      ? "Add a password"
      : passwordRuleScore <= 2
        ? "Weak"
        : passwordRuleScore <= 4
          ? "Medium"
          : "Strong";
  const requiredInvalid = touched && (!fullName.trim() || !email.trim() || !password.trim());
  const canSubmit = fullName.trim().length > 0 && email.trim().length > 0 && password.trim().length > 0 && !emailInvalid && !passwordInvalid && passwordsMatch && hasUpper && hasLower && hasNumber && hasSpecial;

  const handleSignup = () => {
    setTouched(true);
    if (!canSubmit) {
      const missing: string[] = [];
      if (!fullName.trim()) missing.push('full name');
      if (!email.trim() || emailInvalid) missing.push('valid email');
      if (!password.trim() || passwordInvalid) missing.push('password (min 8 chars)');
      if (!hasUpper) missing.push('an uppercase letter');
      if (!hasLower) missing.push('a lowercase letter');
      if (!hasNumber) missing.push('a number');
      if (!hasSpecial) missing.push('a special character');
      if (!passwordsMatch) missing.push('passwords to match');
      Alert.alert('Error', `Please fix: ${missing.join(', ')}`);
      return;
    }

    navigation.navigate("CreateProfile", {
      fullName,
      email,
      preAuth: true,
      registerData: { fullName, email, password },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.bgTopGlow} />
      <View style={styles.bgBottomGlow} />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View style={styles.headingBlock}><AuthBrandHeader title="Create Account" subtitle="Join our community of digital curators." /></View>
          <View style={styles.form}>
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>FULL NAME</Text>
              <View style={styles.inputWrap}>
                <Text style={styles.leftIcon}>P</Text>
                <AppInput 
                  placeholder="Alex Rivera" 
                  style={[styles.inputWithIcon, requiredInvalid && !fullName.trim() ? styles.inputError : null]} 
                  value={fullName}
                  onChangeText={setFullName}
                />
              </View>
            </View>
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>EMAIL ADDRESS</Text>
              <View style={styles.inputWrap}>
                <Text style={styles.leftIcon}>@</Text>
                <AppInput 
                  placeholder="alex@example.com" 
                  autoCapitalize="none" 
                  style={[styles.inputWithIcon, (requiredInvalid && !email.trim()) || emailInvalid ? styles.inputError : null]} 
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
              {emailInvalid ? <Text style={styles.errorText}>Enter a valid email address.</Text> : null}
            </View>
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>PASSWORD</Text>
              <View style={[styles.inputWrap, { position: "relative" }]}>
                <Text style={styles.leftIcon}>*</Text>
                <AppInput 
                  placeholder="••••••••" 
                  secureTextEntry={!showPassword} 
                  style={[styles.inputWithIcon, (requiredInvalid && !password.trim()) || passwordInvalid ? styles.inputError : null]} 
                  value={password}
                  onChangeText={setPassword}
                />
                <Pressable onPress={() => setShowPassword(s => !s)} style={{ position: "absolute", right: 12, top: 12 }}>
                  <Text style={{ color: "#0061A3", fontWeight: "700" }}>{showPassword ? "Hide" : "Show"}</Text>
                </Pressable>
              </View>
              {passwordInvalid ? <Text style={styles.errorText}>Password must be at least 8 characters.</Text> : null}
              <View style={styles.passwordRulesCard}>
                <View style={styles.passwordStrengthRow}>
                  <Text style={styles.passwordStrengthLabel}>Password strength</Text>
                  <Text
                    style={[
                      styles.passwordStrengthValue,
                      passwordRuleScore <= 2
                        ? styles.passwordStrengthWeak
                        : passwordRuleScore <= 4
                          ? styles.passwordStrengthMedium
                          : styles.passwordStrengthStrong,
                    ]}
                  >
                    {passwordStrengthLabel}
                  </Text>
                </View>
                <View style={styles.passwordMeterTrack}>
                  <View
                    style={[
                      styles.passwordMeterFill,
                      { width: `${(passwordRuleScore / 5) * 100}%` },
                      passwordRuleScore <= 2
                        ? styles.passwordStrengthWeakBg
                        : passwordRuleScore <= 4
                          ? styles.passwordStrengthMediumBg
                          : styles.passwordStrengthStrongBg,
                    ]}
                  />
                </View>
              </View>
            </View>
            <View style={styles.fieldBlock}>
              <Text style={styles.label}>CONFIRM PASSWORD</Text>
              <View style={[styles.inputWrap, { position: "relative" }]}>
                <Text style={styles.leftIcon}>*</Text>
                <AppInput 
                  placeholder="••••••••" 
                  secureTextEntry={!showPassword} 
                  style={[styles.inputWithIcon, touched && !passwordsMatch ? styles.inputError : null]} 
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
                <Pressable onPress={() => setShowPassword(s => !s)} style={{ position: "absolute", right: 12, top: 12 }}>
                  <Text style={{ color: "#0061A3", fontWeight: "700" }}>{showPassword ? "Hide" : "Show"}</Text>
                </Pressable>
              </View>
              {touched && !passwordsMatch ? <Text style={styles.errorText}>Passwords do not match.</Text> : null}
            </View>
            <Pressable 
              onPress={handleSignup} 
              style={[styles.submitPress, !canSubmit && styles.submitDisabled]}
              disabled={!canSubmit}
            >
              <LinearGradient colors={["#0061A3", "#0095F6"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.submitButton}>
                <>
                  <Text style={styles.submitText}>Continue</Text>
                  <Text style={styles.submitArrow}>→</Text>
                </>
              </LinearGradient>
            </Pressable>
          </View>
          <View style={styles.dividerRow}><View style={styles.dividerLine} /><Text style={styles.dividerText}>OR CONTINUE WITH</Text><View style={styles.dividerLine} /></View>
          <Pressable style={styles.socialButton}>
            <Image source={require("../../../assets/google.svg")} style={styles.googleIcon} />
            <Text style={styles.socialText}>Continue with Google</Text>
          </Pressable>
          <View style={styles.footerRow}><Text style={styles.footerCopy}>Already have an account? </Text><Pressable onPress={() => navigation.navigate("Login")}><Text style={styles.footerLink}>Login</Text></Pressable></View>
        </View>
        <Image source={{ uri: "https://lh3.googleusercontent.com/aida-public/AB6AXuAgxRdaJf4Q19cWFFH8THJn9qxZAIL-wk_kyoaxQvncIiaVp-rM-O3RTGkLL8wv4y7qk3iTb3E39eg7IBhYG3NNY7-ps8vq4711S3g8x0pQih5nphYyZ3WwVlcZbqOeY0iZu1E_UThVt7Xi14EUcfyrSMyQMCWfzFj4fqBCmNp2wl1b4fWERm8e19LJNmx0CqZ9twZqKeRHtuHn6ktbWWlyz5vUzuV1_RJIUBR-DmW_cAGvo-tKIFToxG7Cb6TNIaq85MwvuI4iYkmc" }} style={styles.decorationBottom} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" }, container: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 24 },
  bgTopGlow: { position: "absolute", top: -60, left: -70, width: 240, height: 240, borderRadius: 120, backgroundColor: "rgba(0, 97, 163, 0.08)" }, bgBottomGlow: { position: "absolute", bottom: -90, right: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: "rgba(255, 183, 133, 0.14)" },
  content: { width: "100%", maxWidth: 420, alignSelf: "center", gap: 22, paddingTop: 6 }, headingBlock: { alignItems: "center", gap: 8 }, form: { gap: 16 }, fieldBlock: { gap: 8 }, label: { fontSize: 11, fontWeight: "800", letterSpacing: 1.6, color: "#3F4752", paddingHorizontal: 4 },
  inputWrap: { position: "relative", justifyContent: "center" }, leftIcon: { position: "absolute", zIndex: 1, left: 14, color: "#3F4752", fontWeight: "700", width: 20, textAlign: "center" }, inputWithIcon: { paddingLeft: 44, paddingVertical: 14, backgroundColor: "#F3F3F4", borderWidth: 0, borderRadius: 12 },
  inputError: { borderWidth: 1, borderColor: "#DC2626" },
  errorText: { fontSize: 12, color: "#DC2626", fontWeight: "600" },
  submitPress: { 
    borderRadius: 12, 
    overflow: "hidden", 
    ...Platform.select({
      web: { boxShadow: "0px 6px 12px rgba(26, 28, 28, 0.06)" },
      default: { 
        shadowColor: "#1A1C1C", 
        shadowOpacity: 0.06, 
        shadowRadius: 12, 
        shadowOffset: { width: 0, height: 6 } 
      }
    }),
    elevation: 4 
  }, submitButton: { paddingVertical: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }, submitText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" }, submitArrow: { color: "#FFFFFF", fontSize: 18, fontWeight: "700", marginTop: -1 },
  submitDisabled: { opacity: 0.5 },
  passwordRulesCard: {
    marginTop: 8,
    paddingVertical: 6,
    gap: 6,
  },
  passwordStrengthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  passwordStrengthLabel: { fontSize: 12, color: "#475569", fontWeight: "700" },
  passwordStrengthValue: { fontSize: 12, fontWeight: "800" },
  passwordStrengthWeak: { color: "#DC2626" },
  passwordStrengthMedium: { color: "#D97706" },
  passwordStrengthStrong: { color: "#059669" },
  passwordMeterTrack: {
    width: "100%",
    height: 5,
    borderRadius: 999,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
  },
  passwordMeterFill: { height: "100%", borderRadius: 999 },
  passwordStrengthWeakBg: { backgroundColor: "#DC2626" },
  passwordStrengthMediumBg: { backgroundColor: "#D97706" },
  passwordStrengthStrongBg: { backgroundColor: "#059669" },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 }, dividerLine: { flex: 1, height: 1, backgroundColor: "rgba(191, 199, 212, 0.4)" }, dividerText: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2, color: "#707884" },
  socialButton: { 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "center", 
    gap: 10, 
    paddingVertical: 14, 
    borderRadius: 12, 
    borderWidth: 1, 
    borderColor: "rgba(191, 199, 212, 0.5)", 
    backgroundColor: "#FFFFFF", 
    ...Platform.select({
      web: { boxShadow: "0px 4px 10px rgba(26, 28, 28, 0.05)" },
      default: { 
        shadowColor: "#1A1C1C", 
        shadowOpacity: 0.05, 
        shadowRadius: 10, 
        shadowOffset: { width: 0, height: 4 } 
      }
    }),
    elevation: 3 
  },
  googleIcon: { width: 20, height: 20, borderRadius: 10 }, socialText: { fontSize: 15, color: "#1A1C1C", fontWeight: "600" }, footerRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", paddingTop: 2 }, footerCopy: { color: "#3F4752", fontSize: 14, fontWeight: "500" }, footerLink: { color: "#0061A3", fontSize: 14, fontWeight: "800" }, decorationBottom: { position: "absolute", right: -10, bottom: -20, width: 160, height: 160, opacity: 0.18 },
});
