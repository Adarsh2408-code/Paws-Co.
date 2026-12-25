import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { Badge, Button, Card, Chip } from "../../../components/ui";
import { setAppLanguage, type SupportedLanguage } from "../../../i18n";
import { useAuth } from "../../../navigation/AuthContext";
import type { RootCommerceStackParamList } from "../../../navigation/commerceTypes";
import { useAddressesQuery } from "../../../services/addressApi";
import { useMyOrdersQuery } from "../../../services/orderApi";
import { useMyPetsQuery } from "../../../services/petProfileApi";
import { useWishlistQuery } from "../../../services/wishlistApi";
import { borders, colors, spacing, touchTarget, typography } from "../../../theme/tokens";
import { getAuthRoles } from "../../../utils/authRoles";

type NavProp = NativeStackNavigationProp<RootCommerceStackParamList>;

export function AccountScreen() {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated, user, token, roles, signOut } = useAuth();
  const [updatingLang, setUpdatingLang] = useState(false);

  const currentLang: SupportedLanguage = i18n.language?.startsWith("hi") ? "hi" : "en";

  const handleLanguageChange = async (lang: SupportedLanguage) => {
    if (lang === currentLang || updatingLang) return;
    setUpdatingLang(true);
    try {
      await setAppLanguage(lang, { syncProfile: isAuthenticated });
    } catch {
      Alert.alert(t("errors.generic"), t("account.languageDesc"));
    } finally {
      setUpdatingLang(false);
    }
  };

  const combinedRoles = [
    ...roles.map((r) => r.trim().toLowerCase()),
    ...getAuthRoles(user, token),
  ];
  const isSeller = combinedRoles.includes("seller") || combinedRoles.includes("sellerstaff");

  const ordersQuery = useMyOrdersQuery(isAuthenticated, 1, 5);
  const addressesQuery = useAddressesQuery(isAuthenticated);
  const wishlistQuery = useWishlistQuery(isAuthenticated);
  const petsQuery = useMyPetsQuery(isAuthenticated);

  const languageCard = (
    <Card style={styles.card}>
      <Text style={styles.sectionTitle}>{t("account.language")}</Text>
      <Text style={styles.muted}>{t("account.languageDesc")}</Text>
      <View style={styles.langRow}>
        <Chip
          label="English"
          selected={currentLang === "en"}
          onPress={() => void handleLanguageChange("en")}
          style={styles.langChip}
        />
        <Chip
          label="हिन्दी (Hindi)"
          selected={currentLang === "hi"}
          onPress={() => void handleLanguageChange("hi")}
          style={styles.langChip}
        />
      </View>
    </Card>
  );

  if (!isAuthenticated) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Text style={styles.eyebrow}>{t("account.eyebrow")}</Text>
          <Text style={styles.title}>{t("account.guestTitle")}</Text>
          <Text style={styles.muted}>{t("account.guestDesc")}</Text>
          <Button label={t("account.signInCta")} onPress={() => navigation.navigate("Auth")} fullWidth />
        </Card>
        {languageCard}
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrow}>{t("account.signedIn")}</Text>
            <Text style={styles.title}>{user?.fullName || user?.userName || "Pet Parent"}</Text>
            {user?.email ? <Text style={styles.muted}>{user.email}</Text> : null}
          </View>
          {isSeller ? <Badge label="Seller" tone="success" /> : <Badge label="Buyer" tone="accent" />}
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>{t("account.yourAccount")}</Text>

        <Pressable style={styles.menuRow} onPress={() => navigation.navigate("Orders")}>
          <Text style={styles.rowLabel}>{t("account.orders")}</Text>
          <Badge label={`${ordersQuery.data?.totalCount ?? 0}`} tone="neutral" />
        </Pressable>
        <Pressable style={styles.menuRow} onPress={() => navigation.navigate("Addresses")}>
          <Text style={styles.rowLabel}>{t("account.addresses")}</Text>
          <Badge label={`${addressesQuery.data?.length ?? 0}`} tone="neutral" />
        </Pressable>
        <Pressable style={styles.menuRow} onPress={() => navigation.navigate("Wishlist")}>
          <Text style={styles.rowLabel}>{t("account.wishlist")}</Text>
          <Badge label={`${wishlistQuery.data?.length ?? 0}`} tone="neutral" />
        </Pressable>
        <Pressable style={[styles.menuRow, styles.menuRowLast]} onPress={() => navigation.navigate("PetProfiles")}>
          <Text style={styles.rowLabel}>{t("account.myPets")}</Text>
          <Badge label={`${petsQuery.data?.length ?? 0}`} tone="accent" />
        </Pressable>
      </Card>

      {languageCard}

      <Card style={styles.card}>
        <Text style={styles.eyebrow}>{t("account.marketplace")}</Text>
        {isSeller ? (
          <>
            <Text style={styles.sectionTitle}>{t("account.sellerDashboard")}</Text>
            <Text style={styles.muted}>{t("account.sellerDesc")}</Text>
            <Button
              label={t("account.openSellerDashboard")}
              onPress={() => navigation.navigate("SellerDashboard")}
              fullWidth
            />
          </>
        ) : (
          <>
            <Text style={styles.sectionTitle}>{t("account.becomeSeller")}</Text>
            <Text style={styles.muted}>{t("account.becomeSellerDesc")}</Text>
            <Button
              label={t("account.applySellerKyc")}
              variant="accent"
              onPress={() => navigation.navigate("SellerKyc")}
              fullWidth
            />
          </>
        )}
      </Card>

      <Button label={t("account.signOut")} variant="secondary" onPress={() => void signOut()} fullWidth />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  card: { gap: spacing.md },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: spacing.sm },
  eyebrow: { ...typography.eyebrow },
  title: { ...typography.title },
  sectionTitle: { ...typography.heading },
  muted: { ...typography.caption },
  langRow: { flexDirection: "row", gap: spacing.sm },
  langChip: { flex: 1 },
  menuRow: {
    minHeight: touchTarget.minHeight,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.md,
    borderBottomWidth: borders.hairline,
    borderBottomColor: colors.border,
  },
  menuRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
  rowLabel: { ...typography.bodyStrong },
});
