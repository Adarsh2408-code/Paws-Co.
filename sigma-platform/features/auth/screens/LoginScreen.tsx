import React, { useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator, Alert, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppInput from "../components/AppInput";
import AuthBrandHeader from "../components/AuthBrandHeader";
import { useLoginMutation } from "../hooks/useAuthMutation";
import type { AuthStackParamList } from "../../../navigation/types";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "../../../utils/queryClient";

export default function LoginScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  

  const loginMutation = useLoginMutation();

  const handleLogin = () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setPasswordError(null);
    loginMutation.mutate(
      {
        email,
        password,
        twoFactorCode: null,
        twoFactorRecoveryCode: null
      },
      {
        onError: (err: any) => {
          const msg = err.response?.data?.message || "Something went wrong";
          if (err.response?.status === 401 || /invalid credentials|password/i.test(msg)) {
            setPasswordError("Incorrect email or password.");
          } else {
            Alert.alert("Login Failed", msg);
          }
        }
      }
    );
  };


  // Note: RootNavigator automatically switches to MainTabs when the auth state is set in AuthContext.
  // Manual navigation to "MainTabs" from here will fail because it's in a different stack.

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.header}><AuthBrandHeader title="Welcome Back" /></View>
          <View style={styles.formSection}>
            <View style={styles.inputGroup}>
              <AppInput
                placeholder="Phone number, username, or email"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
              <View style={{ position: "relative" }}>
                <AppInput
                  placeholder="Password"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <Pressable
                  onPress={() => setShowPassword(s => !s)}
                  style={{ position: "absolute", right: 12, top: 12 }}
                >
                  <Text style={{ color: "#0061A3", fontWeight: "700" }}>{showPassword ? "Hide" : "Show"}</Text>
                </Pressable>
              </View>
              {passwordError ? <Text style={{ color: "#DC2626", fontSize: 12, marginTop: 6 }}>{passwordError}</Text> : null}
            </View>
            <Pressable
              onPress={handleLogin}
              style={styles.buttonWrap}
              disabled={loginMutation.isPending}
            >
              <LinearGradient colors={["#0061A3", "#0095F6"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.loginButton}>
                {loginMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.loginText}>Log in</Text>
                )}
              </LinearGradient>
            </Pressable>
            <View style={styles.orRow}><View style={styles.orLine} /><Text style={styles.orText}>OR</Text><View style={styles.orLine} /></View>
            <View style={styles.linksColumn}>
              <Pressable style={styles.googleRow}>
                <Image source={require("../../../assets/google.svg")} style={styles.googleIcon} />
                <Text style={styles.googleText}>Continue with Google</Text>
              </Pressable>
              <Pressable onPress={() => navigation.navigate("ForgotPassword")}><Text style={styles.forgot}>Forgot password?</Text></Pressable>
            </View>
          </View>
          <View style={styles.separator} />
          <View style={styles.signupRow}><Text style={styles.signupCopy}>Don't have an account? </Text><Pressable onPress={() => navigation.navigate("Signup")}><Text style={styles.signupLink}>Sign up</Text></Pressable></View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F9F9F9" }, container: { flexGrow: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 24, paddingVertical: 20 },
  glowTop: { position: "absolute", top: -120, right: -100, width: 360, height: 360, borderRadius: 180, backgroundColor: "rgba(0, 97, 163, 0.10)" }, glowBottom: { position: "absolute", bottom: -130, left: -120, width: 360, height: 360, borderRadius: 180, backgroundColor: "rgba(255, 183, 133, 0.18)" },
  card: { width: "100%", maxWidth: 350 }, header: { alignItems: "center", marginBottom: 20 }, formSection: { gap: 14 }, inputGroup: { gap: 10 },
  buttonWrap: { borderRadius: 10, overflow: "hidden" }, loginButton: { paddingVertical: 11, alignItems: "center", justifyContent: "center", borderRadius: 10 }, loginText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  orRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 }, orLine: { flex: 1, height: 1, backgroundColor: "rgba(191, 199, 212, 0.45)" }, orText: { fontSize: 12, fontWeight: "800", color: "#3F4752", letterSpacing: 1.4 },
  linksColumn: { alignItems: "center", gap: 14 }, googleRow: { flexDirection: "row", alignItems: "center", gap: 8 }, googleIcon: { width: 20, height: 20, textAlign: "center", lineHeight: 20, fontWeight: "700", color: "#0061A3" }, googleText: { fontSize: 14, color: "#0061A3", fontWeight: "700" }, forgot: { fontSize: 12, color: "#00497D", fontWeight: "500" },
  separator: { marginTop: 20, marginBottom: 14, width: "100%", height: 1, backgroundColor: "rgba(191, 199, 212, 0.35)" }, signupRow: { flexDirection: "row", justifyContent: "center", alignItems: "center" }, signupCopy: { fontSize: 14, color: "#1A1C1C" }, signupLink: { fontSize: 14, fontWeight: "700", color: "#0061A3" },
});
