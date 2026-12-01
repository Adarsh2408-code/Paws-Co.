import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useChatInfoData } from "../hooks/useChatInfoData";
import type { FeedStackParamList } from "../../../navigation/types";

export default function ChatDetailsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<FeedStackParamList>>();
  const route = useRoute<RouteProp<FeedStackParamList, "ChatDetails">>();
  const { info } = useChatInfoData(route.params.chatId);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable onPress={() => navigation.goBack()}><Text style={styles.icon}>←</Text></Pressable>
          <Text style={styles.title}>Details</Text>
        </View>
        <Text style={styles.icon}>⋯</Text>
      </View>

      <ScrollView contentContainerStyle={styles.main} showsVerticalScrollIndicator={false}>
        <View style={styles.profileSection}>
          <View style={styles.profileRing}>
            <Image source={{ uri: info?.avatar }} style={styles.profileImage} />
            <View style={styles.onlineDot} />
          </View>
          <Text style={styles.profileName}>{info?.name ?? "User"}</Text>
          <Text style={styles.profileHandle}>{info?.username ?? "@user"}</Text>
          <Text style={styles.profileMeta}>{info?.status ?? "Recently active"} • {info?.location ?? "Unknown"}</Text>
        </View>

        <View style={styles.actionsRow}>
          {(info?.actions ?? []).map((item) => (
            <View key={item.id} style={styles.actionItem}>
              <View style={styles.actionIconWrap}><Text style={styles.actionIcon}>{item.icon}</Text></View>
              <Text style={styles.actionLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.tabsWrap}>
          {(info?.tabs ?? []).map((tab) => <Text key={tab.id} style={[styles.tab, tab.active ? styles.tabActive : null]}>{tab.label}</Text>)}
        </View>

        <View style={styles.sectionRow}><Text style={styles.sectionTitle}>RECENT MEDIA</Text><Text style={styles.linkText}>{info?.mediaCountLabel ?? "0 photos shared"}</Text></View>
        <View style={styles.mediaGrid}>
          {(info?.media ?? []).map((item) => (
            <View key={item.id} style={styles.mediaCell}>
              <Image source={{ uri: item.image }} style={styles.mediaImage} />
              {item.moreCount ? <View style={styles.mediaOverlay}><Text style={styles.mediaOverlayText}>+{item.moreCount}</Text></View> : null}
            </View>
          ))}
        </View>

        <View style={styles.sectionRow}><Text style={styles.sectionTitle}>SHARED PRODUCTS</Text><Text style={styles.linkText}>View Store</Text></View>
        <View style={styles.productsGrid}>
          {(info?.products ?? []).map((item) => (
            <View key={item.id} style={styles.productCard}>
              <Image source={{ uri: item.image }} style={styles.productImage} />
              <Text style={styles.productName}>{item.name}</Text>
              <Text style={styles.productPrice}>{item.price}</Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionRow}><Text style={styles.sectionTitle}>MENTIONS & POSTS</Text><Text style={styles.linkText}>{info?.linksCountLabel ?? "0 links"}</Text></View>
        {(info?.links ?? []).map((item) => (
          <View key={item.id} style={styles.linkCard}>
            <Text style={styles.linkIcon}>🔗</Text>
            <View style={{ flex: 1 }}><Text style={styles.linkTitle}>{item.title}</Text><Text style={styles.linkMeta}>{item.meta}</Text></View>
            <Text style={styles.linkOpen}>↗</Text>
          </View>
        ))}

        <View style={styles.optionsCard}>
          {(info?.options ?? []).map((item) => (
            <View key={item.id} style={styles.optionRow}>
              <View style={styles.optionLeft}><Text style={styles.optionIcon}>{item.icon}</Text><Text style={styles.optionLabel}>{item.label}</Text></View>
              <Text style={styles.optionChevron}>›</Text>
            </View>
          ))}
        </View>

        <View style={styles.dangerWrap}>
          {(info?.danger ?? []).map((item) => <View key={item.id} style={styles.dangerRow}><Text style={styles.dangerIcon}>{item.icon}</Text><Text style={styles.dangerLabel}>{item.label}</Text></View>)}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F9F9F9" },
  header: { height: 60, paddingHorizontal: 16, backgroundColor: "rgba(255,255,255,0.9)", borderBottomWidth: 1, borderBottomColor: "#EEEEEE", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { fontSize: 22, color: "#1A1C1C" },
  title: { fontSize: 18, fontWeight: "600", color: "#1A1C1C" },
  main: { paddingHorizontal: 12, paddingBottom: 24, gap: 14 },
  profileSection: { alignItems: "center", marginTop: 14 },
  profileRing: { width: 132, height: 132, borderRadius: 66, padding: 4, backgroundColor: "#0095F6", position: "relative" },
  profileImage: { width: "100%", height: "100%", borderRadius: 64, borderWidth: 3, borderColor: "#FFFFFF" },
  onlineDot: { position: "absolute", right: 10, bottom: 10, width: 16, height: 16, borderRadius: 8, backgroundColor: "#10B981", borderWidth: 2, borderColor: "#FFFFFF" },
  profileName: { fontSize: 24, fontWeight: "800", color: "#1A1C1C", marginTop: 10 },
  profileHandle: { fontSize: 14, color: "#6B7280", marginTop: 2 },
  profileMeta: { fontSize: 13, color: "#4B5563", marginTop: 4 },
  actionsRow: { flexDirection: "row", justifyContent: "space-around", marginTop: 8 },
  actionItem: { alignItems: "center", gap: 6 },
  actionIconWrap: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#F3F3F4", alignItems: "center", justifyContent: "center" },
  actionIcon: { fontSize: 18 },
  actionLabel: { fontSize: 11, fontWeight: "700", color: "#6B7280", textTransform: "uppercase" },
  tabsWrap: { flexDirection: "row", backgroundColor: "#F3F3F4", borderRadius: 999, padding: 4, marginHorizontal: 6 },
  tab: { flex: 1, textAlign: "center", fontSize: 13, color: "#6B7280", paddingVertical: 8, borderRadius: 999 },
  tabActive: { backgroundColor: "#FFFFFF", color: "#1A1C1C", fontWeight: "700" },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 6, marginTop: 4 },
  sectionTitle: { fontSize: 12, fontWeight: "800", color: "#6B7280" },
  linkText: { fontSize: 12, color: "#0095F6", fontWeight: "600" },
  mediaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 3, paddingHorizontal: 6 },
  mediaCell: { width: "32.5%", aspectRatio: 1, borderRadius: 4, overflow: "hidden", position: "relative", backgroundColor: "#E5E7EB" },
  mediaImage: { width: "100%", height: "100%" },
  mediaOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" },
  mediaOverlayText: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  productsGrid: { flexDirection: "row", gap: 10, paddingHorizontal: 6 },
  productCard: { flex: 1 },
  productImage: { width: "100%", aspectRatio: 4 / 5, borderRadius: 12, backgroundColor: "#E5E7EB" },
  productName: { fontSize: 13, fontWeight: "700", color: "#1A1C1C", marginTop: 6 },
  productPrice: { fontSize: 13, fontWeight: "700", color: "#4B5563", marginTop: 2 },
  linkCard: { marginHorizontal: 6, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#EEEEEE", borderRadius: 14, padding: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  linkIcon: { fontSize: 16 },
  linkTitle: { fontSize: 13, fontWeight: "700", color: "#1A1C1C" },
  linkMeta: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  linkOpen: { fontSize: 16, color: "#9CA3AF" },
  optionsCard: { marginHorizontal: 6, backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#EEEEEE", overflow: "hidden", marginTop: 4 },
  optionRow: { paddingHorizontal: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#F1F1F1", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  optionLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  optionIcon: { fontSize: 16 },
  optionLabel: { fontSize: 15, color: "#1A1C1C" },
  optionChevron: { fontSize: 18, color: "#9CA3AF" },
  dangerWrap: { marginHorizontal: 6, marginTop: 2, gap: 6 },
  dangerRow: { paddingHorizontal: 12, paddingVertical: 12, borderRadius: 12, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#FFF5F5" },
  dangerIcon: { fontSize: 16, color: "#BA1A1A" },
  dangerLabel: { fontSize: 15, fontWeight: "600", color: "#BA1A1A" },
});
