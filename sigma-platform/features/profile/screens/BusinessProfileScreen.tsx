import { useEffect, useState } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import RestAuthService from "../../../services/RestAuthService";
import type { CompanyDetailUpsert } from "../../auth/types/auth.types";
import type { ProfileStackParamList } from "../../../navigation/types";
import BusinessContactSheet from "../components/BusinessContactSheet";

export default function BusinessProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [contactVisible, setContactVisible] = useState(false);
  const [form, setForm] = useState<CompanyDetailUpsert>({
    userName: "",
    companyName: "",
    legalName: "",
    registrationNumber: "",
    industry: "",
    country: "",
    location: "",
    businessAddress: "",
    contactEmail: "",
    contactPhone: "",
    websiteUrl: "",
    bio: "",
    planType: 3,
    businessType: 6,
  });

  useEffect(() => {
    void (async () => {
      try {
        const data = await RestAuthService.getCurrentCompanyDetail();
        setForm({
          userName: data.userName || "",
          companyName: data.companyName || "",
          legalName: data.legalName || "",
          registrationNumber: data.registrationNumber || "",
          industry: data.industry || "",
          country: data.country || "",
          location: data.location || "",
          businessAddress: data.businessAddress || "",
          contactEmail: data.contactEmail || "",
          contactPhone: data.contactPhone || "",
          websiteUrl: data.websiteUrl || "",
          bio: data.bio || "",
          planType: data.planType ?? 3,
          businessType: data.businessType ?? 6,
          isVerified: data.isVerified,
          isActive: data.isActive,
          isBan: data.isBan,
        });
      } catch {
        // keep empty form for first-time business profile creation
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const setField = (key: keyof CompanyDetailUpsert, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const save = async () => {
    if (!form.userName?.trim() || !form.companyName?.trim()) {
      Alert.alert("Missing fields", "Username and company name are required.");
      return;
    }
    setSaving(true);
    try {
      await RestAuthService.upsertCompanyDetailMe({
        ...form,
        userName: form.userName.trim(),
        companyName: form.companyName.trim(),
      });
      Alert.alert("Saved", "Business profile updated.");
    } catch (error: any) {
      Alert.alert("Error", error?.response?.data?.message || "Could not save business profile.");
    } finally {
      setSaving(false);
    }
  };

  const openCall = async () => {
    if (!form.contactPhone?.trim()) return;
    const url = `tel:${form.contactPhone.replace(/\s+/g, "")}`;
    if (await Linking.canOpenURL(url)) await Linking.openURL(url);
  };

  const openEmail = async () => {
    if (!form.contactEmail?.trim()) return;
    const url = `mailto:${form.contactEmail}`;
    if (await Linking.canOpenURL(url)) await Linking.openURL(url);
  };

  const openChat = () => {
    setContactVisible(false);
    const parentNav = navigation.getParent() as any;
    parentNav?.navigate("Home", {
      screen: "Inbox",
    });
  };

  const openLocation = async () => {
    const location = form.location?.trim() || form.businessAddress?.trim();
    if (!location) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
    if (await Linking.canOpenURL(url)) await Linking.openURL(url);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.loading}>Loading business profile...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()}><Text style={styles.back}>←</Text></Pressable>
        <Text style={styles.title}>Business Profile</Text>
        <Pressable onPress={() => setContactVisible(true)}><Text style={styles.contact}>Contact</Text></Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Field label="Username" value={form.userName} onChangeText={(v) => setField("userName", v)} />
        <Field label="Company name" value={form.companyName} onChangeText={(v) => setField("companyName", v)} />
        <Field label="Legal name" value={form.legalName || ""} onChangeText={(v) => setField("legalName", v)} />
        <Field label="Registration number" value={form.registrationNumber || ""} onChangeText={(v) => setField("registrationNumber", v)} />
        <Field label="Industry" value={form.industry || ""} onChangeText={(v) => setField("industry", v)} />
        <Field label="Country" value={form.country || ""} onChangeText={(v) => setField("country", v)} />
        <Field label="Location" value={form.location || ""} onChangeText={(v) => setField("location", v)} />
        <Field label="Business address" value={form.businessAddress || ""} onChangeText={(v) => setField("businessAddress", v)} />
        <Field label="Contact email" value={form.contactEmail || ""} onChangeText={(v) => setField("contactEmail", v)} />
        <Field label="Contact phone" value={form.contactPhone || ""} onChangeText={(v) => setField("contactPhone", v)} />
        <Field label="Website URL" value={form.websiteUrl || ""} onChangeText={(v) => setField("websiteUrl", v)} />
        <Field label="Bio" value={form.bio || ""} onChangeText={(v) => setField("bio", v)} multiline />
      </ScrollView>

      <View style={styles.footer}>
        <Pressable style={[styles.saveBtn, saving && styles.saveBtnDisabled]} onPress={save} disabled={saving}>
          <Text style={styles.saveText}>{saving ? "Saving..." : "Save business profile"}</Text>
        </Pressable>
      </View>

      <BusinessContactSheet
        visible={contactVisible}
        onClose={() => setContactVisible(false)}
        canCall={Boolean(form.contactPhone?.trim())}
        canEmail={Boolean(form.contactEmail?.trim())}
        canLocation={Boolean(form.location?.trim() || form.businessAddress?.trim())}
        onCall={openCall}
        onEmail={openEmail}
        onChat={openChat}
        onGetLocation={openLocation}
      />
    </SafeAreaView>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.label}
        placeholderTextColor="#94A3B8"
        multiline={props.multiline}
        style={[styles.input, props.multiline && styles.multiline]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  topBar: {
    height: 56,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, color: "#1E293B", fontWeight: "700" },
  title: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  contact: { fontSize: 13, fontWeight: "700", color: "#1D4ED8" },
  loading: { marginTop: 20, textAlign: "center", color: "#64748B" },
  content: { padding: 16, gap: 10, paddingBottom: 120 },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: "700", color: "#334155" },
  input: {
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DCE4EE",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    color: "#0F172A",
  },
  multiline: { minHeight: 90, textAlignVertical: "top", paddingTop: 10 },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  saveBtn: {
    height: 46,
    borderRadius: 10,
    backgroundColor: "#0F172A",
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnDisabled: { opacity: 0.7 },
  saveText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
