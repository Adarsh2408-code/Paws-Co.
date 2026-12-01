import { LinearGradient } from "expo-linear-gradient";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState } from "react";
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import type { AuthStackParamList } from "../../../navigation/types";
import { useSendOtpMutation } from "../hooks/useAuthMutation";

export default function BusinessPaywallScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const route = useRoute<RouteProp<AuthStackParamList, "BusinessPaywall">>();
  const sendOtpMutation = useSendOtpMutation();
  const [errorText, setErrorText] = useState<string | null>(null);

  const onContinue = async () => {
    try {
      setErrorText(null);
      await sendOtpMutation.mutateAsync({ email: route.params.registerData.email });
      navigation.navigate("OtpVerification", {
        registerData: route.params.registerData,
      });
    } catch (error: any) {
      setErrorText(error?.response?.data?.message || "Unable to continue right now.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Unlock Sigma Enterprise</Text>
        <Text style={styles.subtitle}>Complete activation to publish products, courses, and access business analytics.</Text>
        <Text style={styles.linkedHint}>Your business profile stays linked to this user login.</Text>

        <View style={styles.card}>
          <Text style={styles.planName}>Enterprise Starter</Text>
          <Text style={styles.planPrice}>INR 999 / month</Text>
          <Text style={styles.planFeature}>- Company feed, products, learning tabs</Text>
          <Text style={styles.planFeature}>- Team invite and delegation tools</Text>
          <Text style={styles.planFeature}>- Marketing analytics dashboard access</Text>
          <Text style={styles.planFeature}>- Monetization enabled</Text>
        </View>

        {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

        <Pressable style={styles.primaryPress} onPress={onContinue} disabled={sendOtpMutation.isPending}>
          <LinearGradient colors={["#1D4ED8", "#60A5FA"]} style={styles.primaryButton}>
            {sendOtpMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.primaryText}>Continue to verification</Text>
            )}
          </LinearGradient>
        </Pressable>

        <Pressable style={styles.secondaryPress} onPress={onContinue} disabled={sendOtpMutation.isPending}>
          <Text style={styles.secondaryText}>Skip payment for now (test mode)</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 24 },
  title: { fontSize: 26, fontWeight: "800", color: "#0F172A" },
  subtitle: { marginTop: 10, fontSize: 14, lineHeight: 20, color: "#475569" },
  linkedHint: { marginTop: 6, fontSize: 12, color: "#1D4ED8", fontWeight: "700" },
  card: {
    marginTop: 24,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#DBEAFE",
    backgroundColor: "#EFF6FF",
    padding: 16,
    gap: 8,
  },
  planName: { fontSize: 16, fontWeight: "800", color: "#1E3A8A" },
  planPrice: { fontSize: 22, fontWeight: "900", color: "#1D4ED8" },
  planFeature: { fontSize: 13, color: "#1E293B", fontWeight: "600" },
  errorText: { marginTop: 12, color: "#DC2626", fontSize: 12, fontWeight: "700" },
  primaryPress: { marginTop: 24, borderRadius: 12, overflow: "hidden" },
  primaryButton: { height: 50, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.8 },
  secondaryPress: { marginTop: 14, alignItems: "center" },
  secondaryText: { color: "#2563EB", fontSize: 13, fontWeight: "700" },
});
