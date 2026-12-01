import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import { useShareContacts } from "../hooks/useShareContacts";
import type { FeedStackParamList } from "../../../navigation/types";
import type { RouteProp } from "@react-navigation/native";

export default function ShareScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const route = useRoute<RouteProp<FeedStackParamList, "Share">>();
  const { contacts, actions } = useShareContacts();
  const { contentType } = route.params;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.backdrop}>
        <View style={styles.mockHeader}><Text style={styles.mockTitle}>The Digital Curator</Text><Text style={styles.mockSearch}>⌕</Text></View>
        <View style={styles.mockBody}><Image source={{ uri: "https://lh3.googleusercontent.com/aida-public/AB6AXuBE8FKiRqqzw9fhYMUQ6rG5_WKdDbdbC2bWFCT-kpXgSs4K3u1YieMjPtT9HPqRKFEW8JCre3MeUSZMPz14o_XL8wBmdNn60aMByj_bzakGjS6umPbwtR25HQZv4KLHTymaNQAAIzmVhhRLTRj-ztDtDObfBlXUzPnFKTfvF3xrQvHgs1eHE4wmS2L5ADyL4O7_K2NMftDh3nAFPE8NdB1CODc2VXNrZIZZiUD04IdR12D4k8Gx7yQxpD_aH6sostfNELXNjqdXB1As" }} style={styles.mockImage} /></View>
      </View>
      <View style={styles.dim} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.searchWrap}><Text style={styles.searchIcon}>⌕</Text><TextInput placeholder="Search people..." placeholderTextColor="rgba(63,71,82,0.6)" style={styles.searchInput} /></View>
        <ScrollView style={styles.contactList} contentContainerStyle={styles.contactListContent} showsVerticalScrollIndicator={false}>
          {contacts.map((contact) => (
            <View key={contact.handle} style={styles.contactItem}>
              <View style={styles.contactLeft}>
                <View style={styles.avatarWrap}><Image source={{ uri: contact.avatar }} style={styles.avatar} />{contact.online ? <View style={styles.onlineDot} /> : null}</View>
                <View><Text style={styles.contactName}>{contact.name}</Text><Text style={styles.contactHandle}>{contact.handle}</Text></View>
              </View>
              <View style={[styles.checkOuter, contact.selected ? styles.checkOuterActive : null]}>{contact.selected ? <Text style={styles.checkMark}>✓</Text> : null}</View>
            </View>
          ))}
        </ScrollView>
        <View style={styles.footer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.actionsRow}>
            {actions.map((action) => (
              <Pressable key={action.label} style={styles.actionItem}><View style={styles.actionCircle}><Text style={styles.actionIcon}>{action.icon}</Text></View><Text style={styles.actionLabel}>{action.label}</Text></Pressable>
            ))}
          </ScrollView>
          <Pressable onPress={() => navigation.goBack()} style={styles.sendBtnWrap}>
            <LinearGradient colors={["#0061A3", "#0095F6"]} style={styles.sendBtn}><Text style={styles.sendBtnText}>Send {contentType}</Text></LinearGradient>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" }, backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "#FFFFFF" },
  mockHeader: { height: 56, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "rgba(191,199,212,0.35)", flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, mockTitle: { fontSize: 24, fontWeight: "700", color: "#0F172A" }, mockSearch: { fontSize: 20, color: "#0F172A" }, mockBody: { padding: 16 }, mockImage: { width: "100%", aspectRatio: 4 / 5, borderRadius: 14, backgroundColor: "#EEEEEE" },
  dim: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" }, sheet: { marginTop: "auto", backgroundColor: "#FFFFFF", borderTopLeftRadius: 36, borderTopRightRadius: 36, maxHeight: "90%", overflow: "hidden" },
  handle: { width: 40, height: 4, borderRadius: 99, backgroundColor: "#E2E2E2", alignSelf: "center", marginTop: 12, marginBottom: 10 },
  searchWrap: { marginHorizontal: 24, marginBottom: 8, borderRadius: 999, backgroundColor: "#F3F3F4", paddingHorizontal: 14, height: 44, flexDirection: "row", alignItems: "center", gap: 8 }, searchIcon: { fontSize: 16, color: "#3F4752" }, searchInput: { flex: 1, fontSize: 14, color: "#1A1C1C" },
  contactList: { flexGrow: 0, maxHeight: 320 }, contactListContent: { paddingHorizontal: 24, paddingBottom: 6 }, contactItem: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10 }, contactLeft: { flexDirection: "row", alignItems: "center", gap: 12 }, avatarWrap: { position: "relative" }, avatar: { width: 56, height: 56, borderRadius: 28 },
  onlineDot: { position: "absolute", right: 0, bottom: 0, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: "#FFFFFF", backgroundColor: "#22C55E" }, contactName: { fontSize: 14, fontWeight: "700", color: "#1A1C1C" }, contactHandle: { fontSize: 12, color: "#3F4752" },
  checkOuter: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: "#BFC7D4", alignItems: "center", justifyContent: "center" }, checkOuterActive: { backgroundColor: "#0061A3", borderColor: "#0061A3" }, checkMark: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  footer: { marginTop: 6, backgroundColor: "rgba(243,243,244,0.45)", borderTopWidth: 1, borderTopColor: "rgba(191,199,212,0.2)", paddingHorizontal: 24, paddingTop: 16, paddingBottom: 20 }, actionsRow: { gap: 18, paddingRight: 24 }, actionItem: { width: 72, alignItems: "center", gap: 8 },
  actionCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "rgba(191,199,212,0.3)", alignItems: "center", justifyContent: "center" }, actionIcon: { fontSize: 22, color: "#1A1C1C" }, actionLabel: { fontSize: 10, fontWeight: "800", color: "#1A1C1C", textTransform: "uppercase", letterSpacing: 0.6, textAlign: "center" },
  sendBtnWrap: { borderRadius: 12, overflow: "hidden", marginTop: 18 }, sendBtn: { height: 52, alignItems: "center", justifyContent: "center" }, sendBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
});
