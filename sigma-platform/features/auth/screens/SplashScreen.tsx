import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect } from "react";
import { ImageBackground, StyleSheet, Text, View, Platform } from "react-native";
import type { AuthStackParamList } from "../../../navigation/types";

export default function SplashScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  useEffect(() => {
    const timer = setTimeout(() => navigation.replace("Login"), 2000);
    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <ImageBackground source={{ uri: "https://lh3.googleusercontent.com/aida-public/AB6AXuDIKSm_i6_plbBSTBlqayGklc8yBoK9YAIWz868suMWvOfFPN4zDviwSqF1QAuSSTAi0VmGNrb9t9qtyW1qVXw-7G5ciFrwl_RJLyhfF186iUTYUfSPSTspK5VAqFfon0f87PgKpqczRxPFaHpqDLlrZC1UTmVnzUBV6410CHeJmvN1bxEvyp2PQI844O9sF-x7jkaOMQNNWrqp3tyl5wJyRKcQOM2eiqV1YDabMQDBq8OQQ85ZxbDf2nBPlgsVzIyAVw-5Xz9ngFeu" }} style={styles.texture} imageStyle={styles.textureImage} />
      <View style={styles.softGlow} />
      <View style={styles.brandCore}>
        <View style={styles.logoWrap}><View style={styles.logoHalo} /><Text style={styles.sigma}>Σ</Text></View>
        <View style={styles.copyBlock}><Text style={styles.brandName}>Sigma</Text><Text style={styles.tagline}>WHERE PRINTING MEETS POSSIBILITY</Text></View>
      </View>
      <View style={styles.bottomDetail}><View style={styles.bottomLine} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF", paddingHorizontal: 24 },
  texture: { ...StyleSheet.absoluteFillObject, opacity: 0.05 },
  textureImage: { opacity: 0.05 },
  softGlow: { position: "absolute", width: 420, height: 420, borderRadius: 210, backgroundColor: "#FFFFFF", opacity: 0.92 },
  brandCore: { alignItems: "center", gap: 20 },
  logoWrap: { width: 180, height: 180, alignItems: "center", justifyContent: "center", position: "relative" },
  logoHalo: { 
    position: "absolute", 
    width: 150, 
    height: 150, 
    borderRadius: 75, 
    backgroundColor: "#F3F3F4", 
    ...Platform.select({
      web: { boxShadow: "0px 8px 30px rgba(0, 0, 0, 0.12)" },
      default: {
        shadowColor: "#000000", 
        shadowOpacity: 0.12, 
        shadowRadius: 30, 
        shadowOffset: { width: 0, height: 8 }, 
        elevation: 8 
      }
    })
  },
  sigma: { 
    fontSize: 124, 
    fontWeight: "800", 
    letterSpacing: -4, 
    lineHeight: 124, 
    color: "#D4AF37", 
    ...Platform.select({
      web: { textShadow: "0px 2px 7px rgba(120, 90, 10, 0.28)" },
      default: {
        textShadowColor: "rgba(120, 90, 10, 0.28)", 
        textShadowOffset: { width: 0, height: 2 }, 
        textShadowRadius: 7 
      }
    })
  },
  copyBlock: { alignItems: "center", gap: 6 },
  brandName: { fontSize: 44, fontWeight: "900", letterSpacing: -1.2, color: "#1A1C1C" },
  tagline: { fontSize: 10, fontWeight: "600", letterSpacing: 2.1, color: "#3F4752" },
  bottomDetail: { position: "absolute", bottom: 64, alignItems: "center" },
  bottomLine: { width: 48, height: 1, backgroundColor: "rgba(191, 199, 212, 0.6)" },
});
