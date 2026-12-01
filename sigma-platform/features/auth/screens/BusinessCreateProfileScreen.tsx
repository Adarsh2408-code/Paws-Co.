import { LinearGradient } from "expo-linear-gradient";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState } from "react";
import { ActivityIndicator, Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { AuthStackParamList } from "../../../navigation/types";
import {
  useRegisterEjabberdMutation,
  useSendOtpMutation,
  useUpdateUserDetailsMeMutation,
} from "../hooks/useAuthMutation";
import { useToast } from "../../shared/components";
import { useAuth } from "../../../navigation/AuthContext";
import RestAuthService from "../../../services/RestAuthService";
import { uploadImageFromUri } from "../../../services/mediaService";
import { AuthStorage } from "../../../utils/AuthStorage";
import { registerDeviceSessionAfterAuth } from "../../../utils/deviceSessionRegistration";
import { mapApiUserToAuth } from "../utils/mapApiUserToAuth";
import { pickProfileImageFromCamera, pickProfileImageFromLibrary, runAfterUiDismiss } from "../utils/profileImagePicker";
import { mapAuthErrorMessage } from "../utils/authErrorMessages";

const USERNAME_REGEX = /^[a-zA-Z0-9._]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const WEBSITE_REGEX = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
type CountryDialOption = { flag: string; label: string; code: string };
const COUNTRY_DIAL_OPTIONS: CountryDialOption[] = [
  { flag: "🇮🇳", label: "India", code: "+91" },
  { flag: "🇺🇸", label: "United States", code: "+1" },
  { flag: "🇬🇧", label: "United Kingdom", code: "+44" },
  { flag: "🇦🇪", label: "United Arab Emirates", code: "+971" },
  { flag: "🇸🇬", label: "Singapore", code: "+65" },
  { flag: "🇦🇺", label: "Australia", code: "+61" },
  { flag: "🇨🇦", label: "Canada", code: "+1" },
  { flag: "🇩🇪", label: "Germany", code: "+49" },
  { flag: "🇫🇷", label: "France", code: "+33" },
  { flag: "🇯🇵", label: "Japan", code: "+81" },
];

export default function BusinessCreateProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const route = useRoute<RouteProp<AuthStackParamList, "BusinessCreateProfile">>();
  const { setAuthState } = useAuth();
  const { showToast } = useToast();

  const updateDetailsMutation = useUpdateUserDetailsMeMutation();
  const sendOtpMutation = useSendOtpMutation();
  const registerEjabberdMutation = useRegisterEjabberdMutation();

  const [validationError, setValidationError] = useState<string | null>(null);

  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState("");
  const [legalEntityName, setLegalEntityName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [taxId, setTaxId] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [selectedBusinessDialCode, setSelectedBusinessDialCode] = useState<CountryDialOption>(COUNTRY_DIAL_OPTIONS[0]);
  const [businessPhoneNumber, setBusinessPhoneNumber] = useState("");
  const [website, setWebsite] = useState("");
  const [industry, setIndustry] = useState("");
  const [businessCountry, setBusinessCountry] = useState("");
  const [businessCity, setBusinessCity] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [contactPersonName, setContactPersonName] = useState("");
  const [contactPersonRole, setContactPersonRole] = useState("");
  const [complianceAccepted, setComplianceAccepted] = useState(false);
  const [dialCodeModalVisible, setDialCodeModalVisible] = useState(false);
  const businessPhone = `${selectedBusinessDialCode.code} ${businessPhoneNumber.trim()}`.trim();

  const chooseBusinessLogo = () => {
    Alert.alert("Add business logo", "Choose source", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Use camera",
        onPress: () => {
          runAfterUiDismiss(() => {
            void (async () => {
              const uri = await pickProfileImageFromCamera({
                mediaTypes: ["images"],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.9,
              });
              if (uri) setLogoUri(uri);
            })();
          });
        },
      },
      {
        text: "Photo library",
        onPress: () => {
          runAfterUiDismiss(() => {
            void (async () => {
              const uri = await pickProfileImageFromLibrary({
                mediaTypes: ["images"],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.9,
              });
              if (uri) setLogoUri(uri);
            })();
          });
        },
      },
    ]);
  };

  const chooseBusinessDialCode = () => {
    setDialCodeModalVisible(true);
  };

  const validate = () => {
    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3 || trimmedUsername.length > 16) return "Username must be between 3 and 16 characters.";
    if (!USERNAME_REGEX.test(trimmedUsername)) return "Username can only contain letters, numbers, dots (.), and underscores (_).";
    if (!bio.trim()) return "Please add a short business bio.";
    const required = [
      businessName,
      legalEntityName,
      registrationNumber,
      businessEmail,
      businessPhoneNumber,
      website,
      industry,
      businessCountry,
      businessCity,
      businessAddress,
      contactPersonName,
      contactPersonRole,
    ].every((v) => v.trim().length > 0);
    if (!required) return "Please complete all required business fields.";
    if (!EMAIL_REGEX.test(businessEmail.trim())) return "Enter a valid official business email.";
    if (!WEBSITE_REGEX.test(website.trim())) return "Enter a valid website URL starting with http:// or https://.";
    if (!complianceAccepted) return "Please confirm business verification data is accurate.";
    return null;
  };

  const onSubmit = async () => {
    const error = validate();
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError(null);

    try {
      const planType = 4;

      if (route.params.preAuth && route.params.registerData) {
        navigation.navigate("BusinessPaywall", {
          registerData: {
            ...route.params.registerData,
            profileDraft: {
              userName: username.trim(),
              bio: bio.trim(),
              planType,
              profileImageUri: logoUri,
              businessProfile: {
                businessName: businessName.trim(),
                legalEntityName: legalEntityName.trim(),
                businessEmail: businessEmail.trim(),
                businessPhone: businessPhone.trim(),
                website: website.trim(),
                registrationNumber: registrationNumber.trim(),
                taxId: taxId.trim(),
                industry: industry.trim(),
                businessCountry: businessCountry.trim(),
                businessCity: businessCity.trim(),
                businessAddress: businessAddress.trim(),
                contactPersonName: contactPersonName.trim(),
                contactPersonRole: contactPersonRole.trim(),
                complianceAccepted,
              },
            },
          }
        });
        return;
      }

      let logoUrl: string | null = null;
      if (logoUri) {
        logoUrl = await uploadImageFromUri(logoUri, `business-logo-${Date.now()}.jpg`, "profiles");
      }

      await updateDetailsMutation.mutateAsync({
        userId: null,
        userName: username.trim(),
        fullName: route.params.fullName,
        dateOfBirth: null,
        gender: 1,
        country: businessCountry.trim(),
        location: `${businessCity.trim()}, ${businessCountry.trim()}`,
        ipAddress: null,
        bio: bio.trim(),
        title: businessName.trim(),
        planType,
        isActive: true,
        isBan: false,
        profileImage: logoUrl,
      });

      await RestAuthService.upsertCompanyDetailMe({
        userName: username.trim(),
        companyName: businessName.trim(),
        legalName: legalEntityName.trim() || undefined,
        registrationNumber: [registrationNumber.trim(), taxId.trim()].filter(Boolean).join(" | ") || undefined,
        industry: industry.trim() || undefined,
        country: businessCountry.trim() || undefined,
        location: `${businessCity.trim()}, ${businessCountry.trim()}`,
        businessAddress: businessAddress.trim() || undefined,
        contactEmail: businessEmail.trim() || undefined,
        contactPhone: businessPhone.trim() || undefined,
        websiteUrl: website.trim() || undefined,
        bio: `${bio.trim()} | Contact: ${contactPersonName.trim()} - ${contactPersonRole.trim()}`,
        planType,
        isVerified: false,
        isActive: true,
        isBan: false,
        businessType: 6,
      });

      try {
        const user = await RestAuthService.getCurrentUser();
        await registerEjabberdMutation.mutateAsync({
          username: String(user.profileId),
          password: String(user.profileId),
        });
        const fresh = await RestAuthService.getCurrentUser();
        const authUser = mapApiUserToAuth(fresh);
        await AuthStorage.saveUser(fresh);
        setAuthState(authUser, route.params.accessToken ?? "");
        void registerDeviceSessionAfterAuth();
      } catch {
        const user = await RestAuthService.getCurrentUser();
        const authUser = mapApiUserToAuth(user);
        await AuthStorage.saveUser(user);
        setAuthState(authUser, route.params.accessToken ?? "");
        void registerDeviceSessionAfterAuth();
      }

      showToast({ type: "success", message: "Business account setup complete." });
    } catch (submitError: any) {
      setValidationError(mapAuthErrorMessage(submitError, "Failed to save business profile. Please try again."));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <Text style={styles.title}>Business Account Setup</Text>
        <View style={styles.spacer} />
      </View>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>Create your business profile with verifiable company information.</Text>
        <Text style={styles.linkedHint}>This business profile will be linked to your personal user account.</Text>

        <View style={styles.logoWrap}>
          <Pressable style={styles.logoPicker} onPress={chooseBusinessLogo}>
            {logoUri ? (
              <Image source={{ uri: logoUri }} style={styles.logoImage} />
            ) : (
              <View style={styles.logoPlusWrap}>
                <Text style={styles.logoPlus}>＋</Text>
              </View>
            )}
          </Pressable>
          <Text style={styles.logoLabel}>Logo</Text>
        </View>

        <Field label="Username" value={username} onChangeText={setUsername} placeholder="letters, numbers, dots, underscores" />
        <Field label="Business / brand name" value={businessName} onChangeText={setBusinessName} />
        <Field label="Legal entity name" value={legalEntityName} onChangeText={setLegalEntityName} />
        <Field label="Registration number" value={registrationNumber} onChangeText={setRegistrationNumber} />
        <Field label="Tax ID (optional)" value={taxId} onChangeText={setTaxId} />
        <Field label="Official business email" value={businessEmail} onChangeText={setBusinessEmail} keyboardType="email-address" autoCapitalize="none" />
        <View style={styles.fieldBlock}>
          <Text style={styles.label}>Business phone</Text>
          <View style={styles.phoneRow}>
            <Pressable style={styles.codePicker} onPress={chooseBusinessDialCode}>
              <Text style={styles.codePickerText}>
                {selectedBusinessDialCode.flag} {selectedBusinessDialCode.code}
              </Text>
              <Text style={styles.codePickerChevron}>▾</Text>
            </Pressable>
            <TextInput
              value={businessPhoneNumber}
              onChangeText={(text) => setBusinessPhoneNumber(text.replace(/[^\d]/g, ""))}
              placeholder="Phone number"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              style={[styles.input, styles.phoneNumberInput]}
            />
          </View>
        </View>
        <Field label="Website" value={website} onChangeText={setWebsite} autoCapitalize="none" />
        <Field label="Industry" value={industry} onChangeText={setIndustry} />
        <Field label="Country" value={businessCountry} onChangeText={setBusinessCountry} />
        <Field label="City" value={businessCity} onChangeText={setBusinessCity} />
        <Field label="Registered address" value={businessAddress} onChangeText={setBusinessAddress} />
        <Field label="Contact person name" value={contactPersonName} onChangeText={setContactPersonName} />
        <Field label="Contact person role" value={contactPersonRole} onChangeText={setContactPersonRole} />

        <Text style={styles.label}>Business Bio</Text>
        <TextInput
          value={bio}
          onChangeText={(text) => setBio(text.slice(0, 200))}
          placeholder="Tell customers what your business does"
          placeholderTextColor="#94A3B8"
          multiline
          numberOfLines={4}
          style={[styles.input, styles.bioInput]}
        />

        <Pressable style={styles.checkboxRow} onPress={() => setComplianceAccepted((prev) => !prev)}>
          <View style={[styles.checkbox, complianceAccepted && styles.checkboxChecked]}>
            {complianceAccepted ? <Text style={styles.checkboxTick}>✓</Text> : null}
          </View>
          <Text style={styles.checkboxText}>I confirm this data is accurate and can be verified.</Text>
        </Pressable>
      </ScrollView>
      <Modal visible={dialCodeModalVisible} transparent animationType="fade" onRequestClose={() => setDialCodeModalVisible(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setDialCodeModalVisible(false)}>
          <Pressable style={styles.modalSheet} onPress={() => undefined}>
            <Text style={styles.modalTitle}>Select country code</Text>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalList}>
              {COUNTRY_DIAL_OPTIONS.map((option) => (
                <Pressable
                  key={`${option.label}-${option.code}`}
                  style={styles.modalOption}
                  onPress={() => {
                    setSelectedBusinessDialCode(option);
                    setDialCodeModalVisible(false);
                  }}
                >
                  <Text style={styles.modalOptionText}>
                    {option.flag} {option.label}
                  </Text>
                  <Text style={styles.modalOptionCode}>{option.code}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <View style={styles.bottomActionWrap}>
        {validationError ? <Text style={styles.errorText}>{validationError}</Text> : null}
        <Pressable style={styles.continuePress} onPress={onSubmit} disabled={updateDetailsMutation.isPending || sendOtpMutation.isPending}>
          <LinearGradient colors={["#1D4ED8", "#60A5FA"]} style={styles.continueButton}>
            {updateDetailsMutation.isPending || sendOtpMutation.isPending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.continueText}>Create Business Account</Text>
                <Text style={styles.continueArrow}>→</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "email-address" | "phone-pad";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
}) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder || props.label}
        placeholderTextColor="#94A3B8"
        style={styles.input}
        keyboardType={props.keyboardType}
        autoCapitalize={props.autoCapitalize}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  topBar: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  backButton: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  backIcon: { color: "#1D4ED8", fontSize: 24 },
  title: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  spacer: { width: 32 },
  container: { paddingHorizontal: 18, paddingBottom: 130, gap: 10 },
  subtitle: { fontSize: 13, color: "#475569", lineHeight: 18, marginBottom: 4 },
  linkedHint: { fontSize: 12, color: "#1D4ED8", fontWeight: "700", marginBottom: 2 },
  logoWrap: { alignItems: "center", marginBottom: 4, gap: 6 },
  logoPicker: {
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoImage: { width: "100%", height: "100%" },
  logoPlusWrap: { alignItems: "center", justifyContent: "center" },
  logoPlus: { color: "#1D4ED8", fontWeight: "500", fontSize: 34, lineHeight: 34 },
  logoLabel: { fontSize: 12, color: "#475569", fontWeight: "700" },
  fieldBlock: { gap: 6 },
  label: { fontSize: 12, fontWeight: "700", color: "#3F4752" },
  phoneRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  codePicker: {
    minHeight: 42,
    minWidth: 116,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DCE4EE",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  codePickerText: { color: "#0F172A", fontSize: 13, fontWeight: "700" },
  codePickerChevron: { color: "#64748B", fontSize: 14, marginLeft: 6 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.35)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  modalSheet: {
    maxHeight: "70%",
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  modalTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginBottom: 10, paddingHorizontal: 4 },
  modalList: { gap: 2, paddingBottom: 4 },
  modalOption: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFC",
  },
  modalOptionText: { color: "#0F172A", fontSize: 14, fontWeight: "600" },
  modalOptionCode: { color: "#334155", fontSize: 13, fontWeight: "800" },
  input: {
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DCE4EE",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    color: "#0F172A",
    fontSize: 13,
  },
  phoneNumberInput: { flex: 1 },
  bioInput: { minHeight: 96, paddingTop: 10, textAlignVertical: "top" },
  checkboxRow: { marginTop: 6, flexDirection: "row", alignItems: "center", gap: 10 },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: "#94A3B8", alignItems: "center", justifyContent: "center" },
  checkboxChecked: { backgroundColor: "#1D4ED8", borderColor: "#1D4ED8" },
  checkboxTick: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  checkboxText: { flex: 1, fontSize: 12, color: "#334155", fontWeight: "600" },
  bottomActionWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: "#FFFFFF",
    ...Platform.select({
      web: { boxShadow: "0px -4px 12px rgba(26, 28, 28, 0.08)" },
      default: {
        shadowColor: "#1A1C1C",
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -4 },
      },
    }),
    elevation: 8,
  },
  continuePress: { borderRadius: 8, overflow: "hidden" },
  continueButton: { height: 48, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 },
  continueText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1.1 },
  continueArrow: { color: "#FFFFFF", fontSize: 20, fontWeight: "700" },
  errorText: { color: "#DC2626", fontSize: 12, fontWeight: "700", textAlign: "center", marginBottom: 8 },
});
