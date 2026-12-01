import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useAccountSettingsSeed } from "../hooks/useAccountSettingsSeed";
import { getSettingsDetailResources } from "../services/profileService";
import { ScreenLoader, useToast } from "../../shared/components";
import type { AccountSettingsForm } from "../types/profile.types";
import type { ProfileStackParamList } from "../../../navigation/types";
import RestAuthService from "../../../services/RestAuthService";
import { useAuth } from "../../../navigation/AuthContext";
import type { UserSessionDto } from "../../auth/types/auth.types";
import { AuthStorage } from "../../../utils/AuthStorage";
import { getApiErrorMessage } from "../../auth/utils/authErrorMessages";
import { mapApiUserToAuth } from "../../auth/utils/mapApiUserToAuth";

function maskEmailForDisplay(email: string): string {
  const parts = email.split("@");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return email;
  const local = parts[0];
  const domain = parts[1];
  const shown = local.length <= 2 ? `${local[0] ?? "*"}*` : `${local.slice(0, 2)}***`;
  return `${shown}@${domain}`;
}

const emptyForm: AccountSettingsForm = {
  fullName: "",
  email: "",
  phone: "",
  username: "",
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export default function SettingsDetailScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const route = useRoute<RouteProp<ProfileStackParamList, "SettingsDetail">>();
  const { itemId } = route.params;
  const seed = useAccountSettingsSeed();
  const { showToast } = useToast();
  const { refreshRoles, setAccountTierForPreview, user: authUser, signOut, setAuthState } = useAuth();
  const [language, setLanguage] = useState("");
  const [timeZoneId, setTimeZoneId] = useState("");
  const [regionalBusy, setRegionalBusy] = useState(false);
  const [sessions, setSessions] = useState<UserSessionDto[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sessionActionId, setSessionActionId] = useState<string | null>(null);
  const [passwordMode, setPasswordMode] = useState<"current" | "otp">("current");
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [deleteAccountPassword, setDeleteAccountPassword] = useState("");
  const [deleteAccountBusy, setDeleteAccountBusy] = useState(false);
  const [usernameBusy, setUsernameBusy] = useState(false);

  const [form, setForm] = useState<AccountSettingsForm>(emptyForm);
  const [toggleMap, setToggleMap] = useState<Record<string, boolean>>({});
  const [profileType, setProfileType] = useState<"User" | "Business" | "Mentor">("User");

  const [fallbackSummaries, setFallbackSummaries] = useState<Record<string, string>>({});
  const [learningPrefs, setLearningPrefs] = useState<{ playback: { label: string; value: string }; subtitles: { label: string; value: string } } | null>(null);
  const [genericCopy, setGenericCopy] = useState<{ fallbackMessage: string; rowExplore: string; rowData: string } | null>(null);

  useEffect(() => {
    void getSettingsDetailResources().then((res) => {
      setFallbackSummaries(res.fallbackSummaries);
      setLearningPrefs(res.learningPrefs);
      setGenericCopy(res.genericCopy);
    });
  }, []);

  useEffect(() => {
    if (itemId !== "regional-settings") return;
    void (async () => {
      try {
        const p = await RestAuthService.getUserPreferencesMe();
        setLanguage(p.language ?? "");
        setTimeZoneId(p.timeZoneId ?? "");
      } catch {
        /* ignore */
      }
    })();
  }, [itemId]);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const sid = await AuthStorage.getCurrentSessionId();
      setCurrentSessionId(sid);
      const list = await RestAuthService.getMySessions();
      setSessions(list);
    } catch {
      showToast({ type: "error", message: "Could not load sessions." });
    } finally {
      setSessionsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (itemId !== "login-activity") return;
    void loadSessions();
  }, [itemId, loadSessions]);

  useLayoutEffect(() => {
    if (!seed) return;
    setForm(seed.form);
    setToggleMap(seed.toggleDefaults);
    setProfileType(seed.profileType);
  }, [seed]);

  const renderRowAction = (label: string, value?: string, destructive?: boolean) => (
    <Pressable style={styles.simpleRow}>
      <Text style={[styles.simpleRowLabel, destructive && styles.dangerText]}>{label}</Text>
      <View style={styles.simpleRowRight}>
        {value ? <Text style={styles.simpleRowValue}>{value}</Text> : null}
        <Text style={styles.chevron}>›</Text>
      </View>
    </Pressable>
  );

  const handleSaved = (label = "Changes saved") => showToast({ type: "success", message: label });
  const handleDanger = (message: string, confirmLabel: string) => {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(`${message}\n\nContinue?`)) {
        showToast({ type: "success", message: `${confirmLabel} complete` });
      }
      return;
    }
    Alert.alert("Please confirm", message, [
      { text: "Cancel", style: "cancel" },
      { text: confirmLabel, style: "destructive", onPress: () => showToast({ type: "success", message: `${confirmLabel} complete` }) },
    ]);
  };

  const runDeleteAccount = async () => {
    setDeleteAccountBusy(true);
    try {
      await RestAuthService.deleteMyAccount(deleteAccountPassword.trim());
      await signOut();
      showToast({ type: "success", message: "Your account has been deleted" });
    } catch (e: unknown) {
      showToast({
        type: "error",
        message: getApiErrorMessage(e, "Could not delete account. Check your password."),
      });
    } finally {
      setDeleteAccountBusy(false);
    }
  };

  const onDeleteAccountPress = () => {
    const pwd = deleteAccountPassword.trim();
    if (!pwd) {
      showToast({ type: "error", message: "Please enter your current password to delete your account." });
      return;
    }
    const message = "This cannot be undone. Delete your account permanently?";
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(message)) {
        void runDeleteAccount();
      }
      return;
    }
    Alert.alert("Delete profile permanently?", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => void runDeleteAccount() },
    ]);
  };

  /** These screens do not need profile seed; skipping avoids an extra loading gate. */
  const skipSeedLoader =
    itemId === "delete-profile" ||
    itemId === "disable-profile" ||
    itemId === "regional-settings" ||
    itemId === "login-activity" ||
    itemId === "logout-all" ||
    itemId === "logout";
  if (!seed && !skipSeedLoader) {
    return <ScreenLoader label="Loading settings..." />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>{route.params.title}</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {itemId === "personal-info" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Edit your details</Text>
            <TextInput value={form.fullName} onChangeText={(value) => setForm((prev) => ({ ...prev, fullName: value }))} style={styles.input} placeholder="Full name" />
            <TextInput value={form.email} onChangeText={(value) => setForm((prev) => ({ ...prev, email: value }))} style={styles.input} placeholder="Email" keyboardType="email-address" autoCapitalize="none" />
            <TextInput value={form.phone} onChangeText={(value) => setForm((prev) => ({ ...prev, phone: value }))} style={styles.input} placeholder="Phone" keyboardType="phone-pad" />
            <Pressable style={styles.ctaBtn} onPress={() => handleSaved()}>
              <Text style={styles.ctaText}>Save changes</Text>
            </Pressable>
          </View>
        ) : null}

        {itemId === "username" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Username</Text>
            <TextInput
              value={form.username}
              onChangeText={(value) => setForm((prev) => ({ ...prev, username: value }))}
              style={styles.input}
              autoCapitalize="none"
              editable={!usernameBusy}
            />
            <Text style={styles.helperText}>This appears on your profile and mentions. Use 3–50 characters: letters, numbers, dots, underscores.</Text>
            <Pressable
              style={[styles.ctaBtn, usernameBusy && styles.ctaBtnDisabled]}
              disabled={usernameBusy || !form.username.trim()}
              onPress={() => {
                void (async () => {
                  setUsernameBusy(true);
                  try {
                    await RestAuthService.patchUserDetailsMe({ userName: form.username.trim() });
                    const fresh = await RestAuthService.getCurrentUser();
                    await AuthStorage.saveUser(fresh);
                    setAuthState(mapApiUserToAuth(fresh), (await AuthStorage.getToken()) ?? "");
                    handleSaved("Username updated");
                  } catch (e: unknown) {
                    showToast({ type: "error", message: getApiErrorMessage(e, "Could not update username.") });
                  } finally {
                    setUsernameBusy(false);
                  }
                })();
              }}
            >
              <Text style={styles.ctaText}>{usernameBusy ? "Updating…" : "Update username"}</Text>
            </Pressable>
          </View>
        ) : null}

        {itemId === "profile-type" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Select profile type</Text>
            <View style={styles.segmentWrap}>
              {(["User", "Business", "Mentor"] as const).map((option) => (
                <Pressable key={option} style={[styles.segment, profileType === option && styles.segmentActive]} onPress={() => setProfileType(option)}>
                  <Text style={[styles.segmentText, profileType === option && styles.segmentTextActive]}>{option}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              style={styles.ctaBtn}
              onPress={() => {
                void (async () => {
                  try {
                    const roleName =
                      profileType === "Business"
                        ? "SigmaEnterprise"
                        : profileType === "Mentor"
                          ? "SigmaGold"
                          : "SigmaGeneral";
                    await RestAuthService.switchCurrentUserRoleForTesting(roleName as "SigmaGeneral" | "SigmaGold" | "SigmaEnterprise");
                    await refreshRoles();
                    setAccountTierForPreview(
                      profileType === "Business" ? "enterprise" : profileType === "Mentor" ? "gold" : "general",
                    );
                    handleSaved("User type switched for testing");
                  } catch {
                    showToast({ type: "error", message: "Could not switch user type." });
                  }
                })();
              }}
            >
              <Text style={styles.ctaText}>Save profile type</Text>
            </Pressable>
            <Text style={styles.helperText}>Testing mode: this updates your current identity role and app experience.</Text>
          </View>
        ) : null}

        {itemId === "switch-account" && seed ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Accounts</Text>
            {seed.linkedAccounts.map((acc, index) => (
              <View key={acc.id}>
                {renderRowAction(acc.isCurrent ? `${acc.handle} (current)` : acc.handle)}
                {index < seed.linkedAccounts.length - 1 ? <View style={styles.divider} /> : null}
              </View>
            ))}
            <View style={styles.divider} />
            {renderRowAction(seed.addAccountLabel)}
          </View>
        ) : null}

        {itemId === "change-password" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Change password</Text>
            <Text style={styles.helperText}>Use your current password, or verify with a code emailed to you (same flow as forgot password).</Text>
            <View style={styles.modeRow}>
              <Pressable style={[styles.modeChip, passwordMode === "current" && styles.modeChipActive]} onPress={() => setPasswordMode("current")}>
                <Text style={[styles.modeChipText, passwordMode === "current" && styles.modeChipTextActive]}>Current password</Text>
              </Pressable>
              <Pressable style={[styles.modeChip, passwordMode === "otp" && styles.modeChipActive]} onPress={() => setPasswordMode("otp")}>
                <Text style={[styles.modeChipText, passwordMode === "otp" && styles.modeChipTextActive]}>Email code</Text>
              </Pressable>
            </View>

            {passwordMode === "current" ? (
              <>
                <TextInput value={form.currentPassword} onChangeText={(value) => setForm((prev) => ({ ...prev, currentPassword: value }))} style={styles.input} placeholder="Current password" secureTextEntry autoCapitalize="none" />
                <TextInput value={form.newPassword} onChangeText={(value) => setForm((prev) => ({ ...prev, newPassword: value }))} style={styles.input} placeholder="New password (min. 6 characters)" secureTextEntry autoCapitalize="none" />
                <TextInput value={form.confirmPassword} onChangeText={(value) => setForm((prev) => ({ ...prev, confirmPassword: value }))} style={styles.input} placeholder="Confirm new password" secureTextEntry autoCapitalize="none" />
                <Pressable
                  style={[styles.ctaBtn, passwordBusy && styles.ctaBtnDisabled]}
                  disabled={passwordBusy}
                  onPress={() => {
                    const cur = form.currentPassword.trim();
                    const next = form.newPassword.trim();
                    const confirm = form.confirmPassword.trim();
                    if (!cur || !next) {
                      showToast({ type: "error", message: "Fill in all password fields." });
                      return;
                    }
                    if (next.length < 6) {
                      showToast({ type: "error", message: "New password must be at least 6 characters." });
                      return;
                    }
                    if (next !== confirm) {
                      showToast({ type: "error", message: "New password and confirmation do not match." });
                      return;
                    }
                    void (async () => {
                      setPasswordBusy(true);
                      try {
                        await RestAuthService.changePassword(cur, next);
                        setForm((prev) => ({ ...prev, currentPassword: "", newPassword: "", confirmPassword: "" }));
                        handleSaved("Password updated");
                      } catch (e: unknown) {
                        const msg =
                          (e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
                          "Could not update password. Check your current password.";
                        showToast({ type: "error", message: msg });
                      } finally {
                        setPasswordBusy(false);
                      }
                    })();
                  }}
                >
                  {passwordBusy ? <ActivityIndicator color="#005EA0" /> : <Text style={styles.ctaText}>Update password</Text>}
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.helperText}>
                  We will send a verification code to {authUser?.email ? maskEmailForDisplay(authUser.email) : "your account email"}.
                </Text>
                <Pressable
                  style={[styles.ctaBtnSecondary, otpSending && styles.ctaBtnDisabled]}
                  disabled={otpSending}
                  onPress={() => {
                    void (async () => {
                      setOtpSending(true);
                      try {
                        await RestAuthService.sendPasswordResetOtpForCurrentUser();
                        showToast({ type: "success", message: "Check your email for the verification code." });
                      } catch (e: unknown) {
                        const msg =
                          (e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
                          "Could not send code. Try again.";
                        showToast({ type: "error", message: msg });
                      } finally {
                        setOtpSending(false);
                      }
                    })();
                  }}
                >
                  {otpSending ? <ActivityIndicator color="#005EA0" /> : <Text style={styles.ctaText}>Send verification code</Text>}
                </Pressable>
                <TextInput value={otpCode} onChangeText={setOtpCode} style={styles.input} placeholder="Code from email" keyboardType="number-pad" autoCapitalize="none" />
                <TextInput value={form.newPassword} onChangeText={(value) => setForm((prev) => ({ ...prev, newPassword: value }))} style={styles.input} placeholder="New password (min. 6 characters)" secureTextEntry autoCapitalize="none" />
                <TextInput value={form.confirmPassword} onChangeText={(value) => setForm((prev) => ({ ...prev, confirmPassword: value }))} style={styles.input} placeholder="Confirm new password" secureTextEntry autoCapitalize="none" />
                <Pressable
                  style={[styles.ctaBtn, passwordBusy && styles.ctaBtnDisabled]}
                  disabled={passwordBusy}
                  onPress={() => {
                    const code = otpCode.trim();
                    const next = form.newPassword.trim();
                    const confirm = form.confirmPassword.trim();
                    if (!code) {
                      showToast({ type: "error", message: "Enter the code from your email." });
                      return;
                    }
                    if (next.length < 6) {
                      showToast({ type: "error", message: "New password must be at least 6 characters." });
                      return;
                    }
                    if (next !== confirm) {
                      showToast({ type: "error", message: "New password and confirmation do not match." });
                      return;
                    }
                    void (async () => {
                      setPasswordBusy(true);
                      try {
                        await RestAuthService.confirmPasswordResetWithOtp(code, next);
                        setOtpCode("");
                        setForm((prev) => ({ ...prev, newPassword: "", confirmPassword: "" }));
                        handleSaved("Password updated");
                      } catch (e: unknown) {
                        const msg =
                          (e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
                          "Invalid code or password could not be set.";
                        showToast({ type: "error", message: msg });
                      } finally {
                        setPasswordBusy(false);
                      }
                    })();
                  }}
                >
                  {passwordBusy ? <ActivityIndicator color="#005EA0" /> : <Text style={styles.ctaText}>Set new password</Text>}
                </Pressable>
              </>
            )}
          </View>
        ) : null}

        {itemId === "two-fa" ? (
          <View style={styles.card}>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Enable two-factor authentication</Text>
              <Switch
                value={!!toggleMap["2fa-enabled"]}
                onValueChange={(next) => setToggleMap((prev) => ({ ...prev, "2fa-enabled": next }))}
                trackColor={{ false: "#D1D5DB", true: "#93C5FD" }}
                thumbColor={toggleMap["2fa-enabled"] ? "#0061A3" : "#FFFFFF"}
              />
            </View>
            <View style={styles.divider} />
            {renderRowAction("Set up authenticator app")}
            <View style={styles.divider} />
            {renderRowAction("Generate backup codes")}
          </View>
        ) : null}

        {itemId === "regional-settings" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Regional preferences</Text>
            <Text style={styles.helperText}>Language: ISO code such as en, en-US. Time zone: IANA id such as America/New_York.</Text>
            <TextInput value={language} onChangeText={setLanguage} style={styles.input} placeholder="Language (e.g. en)" autoCapitalize="none" editable={!regionalBusy} />
            <TextInput value={timeZoneId} onChangeText={setTimeZoneId} style={styles.input} placeholder="Time zone (e.g. UTC)" autoCapitalize="none" editable={!regionalBusy} />
            <Pressable
              style={[styles.ctaBtn, regionalBusy && styles.ctaBtnDisabled]}
              disabled={regionalBusy}
              onPress={() => {
                void (async () => {
                  setRegionalBusy(true);
                  try {
                    await RestAuthService.patchUserPreferencesMe({
                      language: language.trim() || null,
                      timeZoneId: timeZoneId.trim() || null,
                    });
                    handleSaved("Preferences saved");
                  } catch {
                    showToast({ type: "error", message: "Could not save preferences." });
                  } finally {
                    setRegionalBusy(false);
                  }
                })();
              }}
            >
              <Text style={styles.ctaText}>{regionalBusy ? "Saving…" : "Save"}</Text>
            </Pressable>
          </View>
        ) : null}

        {itemId === "login-activity" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Active sessions</Text>
            <Text style={styles.helperText}>Remove a session to sign that device out on next request (after tokens expire).</Text>
            {sessionsLoading ? (
              <ActivityIndicator color="#005EA0" />
            ) : sessions.length === 0 ? (
              <Text style={styles.helperText}>No sessions recorded yet.</Text>
            ) : (
              sessions.map((s) => {
                const isThis = currentSessionId != null && s.id === currentSessionId;
                const label = [s.deviceLabel, s.ipAddress].filter(Boolean).join(" · ") || "Unknown device";
                const when = new Date(s.lastSeenUtc).toLocaleString();
                return (
                  <View key={s.id} style={{ gap: 6 }}>
                    <View style={styles.simpleRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.simpleRowLabel}>
                          {label}
                          {isThis ? " (this device)" : ""}
                        </Text>
                        <Text style={styles.helperText}>Last active {when}</Text>
                      </View>
                      <Pressable
                        disabled={sessionActionId === s.id}
                        onPress={() => {
                          const msg = isThis
                            ? "This will remove this device from the list. Continue?"
                            : "Sign out this session?";
                          if (Platform.OS === "web") {
                            if (typeof window !== "undefined" && window.confirm(msg)) {
                              void (async () => {
                                setSessionActionId(s.id);
                                try {
                                  await RestAuthService.revokeSession(s.id);
                                  await loadSessions();
                                  handleSaved("Session removed");
                                } catch {
                                  showToast({ type: "error", message: "Could not remove session." });
                                } finally {
                                  setSessionActionId(null);
                                }
                              })();
                            }
                            return;
                          }
                          Alert.alert("Remove session?", msg, [
                            { text: "Cancel", style: "cancel" },
                            {
                              text: "Remove",
                              style: "destructive",
                              onPress: () => {
                                void (async () => {
                                  setSessionActionId(s.id);
                                  try {
                                    await RestAuthService.revokeSession(s.id);
                                    await loadSessions();
                                    handleSaved("Session removed");
                                  } catch {
                                    showToast({ type: "error", message: "Could not remove session." });
                                  } finally {
                                    setSessionActionId(null);
                                  }
                                })();
                              },
                            },
                          ]);
                        }}
                      >
                        <Text style={styles.dangerText}>{sessionActionId === s.id ? "…" : "Remove"}</Text>
                      </Pressable>
                    </View>
                    <View style={styles.divider} />
                  </View>
                );
              })
            )}
          </View>
        ) : null}

        {itemId === "logout-all" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Log out everywhere</Text>
            <Text style={styles.helperText}>Invalidates other sign-ins server-side. This device will also need to sign in again.</Text>
            <Pressable
              style={[styles.ctaBtn, styles.ctaBtnDanger]}
              onPress={() => {
                const msg = "Log out on all devices?";
                const run = () => {
                  void (async () => {
                    try {
                      await RestAuthService.logoutAllSessions();
                      await signOut();
                      showToast({ type: "success", message: "Signed out everywhere" });
                    } catch {
                      showToast({ type: "error", message: "Request failed." });
                    }
                  })();
                };
                if (Platform.OS === "web") {
                  if (typeof window !== "undefined" && window.confirm(msg)) run();
                  return;
                }
                Alert.alert("Log out everywhere?", msg, [
                  { text: "Cancel", style: "cancel" },
                  { text: "Log out", style: "destructive", onPress: run },
                ]);
              }}
            >
              <Text style={[styles.ctaText, styles.ctaTextDanger]}>Log out all devices</Text>
            </Pressable>
          </View>
        ) : null}

        {itemId === "logout" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Sign out</Text>
            <Text style={styles.helperText}>You can sign in again anytime on this device.</Text>
            <Pressable
              style={[styles.ctaBtn, styles.ctaBtnDanger]}
              onPress={() => {
                const run = () => void signOut();
                if (Platform.OS === "web") {
                  if (typeof window !== "undefined" && window.confirm("Sign out?")) run();
                  return;
                }
                Alert.alert("Sign out?", "You will need to sign in again to use your account.", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Sign out", style: "destructive", onPress: run },
                ]);
              }}
            >
              <Text style={[styles.ctaText, styles.ctaTextDanger]}>Sign out</Text>
            </Pressable>
          </View>
        ) : null}

        {itemId === "marketing-preferences" ? (
          <View style={styles.card}>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Product newsletters</Text>
              <Switch
                value={!!toggleMap.newsletters}
                onValueChange={(next) => setToggleMap((prev) => ({ ...prev, newsletters: next }))}
                trackColor={{ false: "#D1D5DB", true: "#93C5FD" }}
                thumbColor={toggleMap.newsletters ? "#0061A3" : "#FFFFFF"}
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Promotional offers</Text>
              <Switch
                value={!!toggleMap.promotions}
                onValueChange={(next) => setToggleMap((prev) => ({ ...prev, promotions: next }))}
                trackColor={{ false: "#D1D5DB", true: "#93C5FD" }}
                thumbColor={toggleMap.promotions ? "#0061A3" : "#FFFFFF"}
              />
            </View>
          </View>
        ) : null}

        {itemId === "learning-prefs" && learningPrefs ? (
          <View style={styles.card}>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Daily learning reminders</Text>
              <Switch
                value={!!toggleMap["learning-reminders"]}
                onValueChange={(next) => setToggleMap((prev) => ({ ...prev, "learning-reminders": next }))}
                trackColor={{ false: "#D1D5DB", true: "#93C5FD" }}
                thumbColor={toggleMap["learning-reminders"] ? "#0061A3" : "#FFFFFF"}
              />
            </View>
            <View style={styles.divider} />
            {renderRowAction(learningPrefs.playback.label, learningPrefs.playback.value)}
            <View style={styles.divider} />
            {renderRowAction(learningPrefs.subtitles.label, learningPrefs.subtitles.value)}
          </View>
        ) : null}

        {itemId === "export-data" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Export your data</Text>
            <Text style={styles.helperText}>Prepare an archive of your account data and activity.</Text>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Include media files</Text>
              <Switch
                value={!!toggleMap["export-include-media"]}
                onValueChange={(next) => setToggleMap((prev) => ({ ...prev, "export-include-media": next }))}
                trackColor={{ false: "#D1D5DB", true: "#93C5FD" }}
                thumbColor={toggleMap["export-include-media"] ? "#0061A3" : "#FFFFFF"}
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Include messages</Text>
              <Switch
                value={!!toggleMap["export-include-messages"]}
                onValueChange={(next) => setToggleMap((prev) => ({ ...prev, "export-include-messages": next }))}
                trackColor={{ false: "#D1D5DB", true: "#93C5FD" }}
                thumbColor={toggleMap["export-include-messages"] ? "#0061A3" : "#FFFFFF"}
              />
            </View>
            <Pressable style={styles.ctaBtn} onPress={() => handleSaved("Export request queued")}>
              <Text style={styles.ctaText}>Request export</Text>
            </Pressable>
          </View>
        ) : null}

        {itemId === "disable-profile" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Disable profile</Text>
            <Text style={styles.helperText}>Your profile will be hidden until you sign in again.</Text>
            <Pressable style={[styles.ctaBtn, styles.ctaBtnDanger]} onPress={() => handleDanger("Disable your profile until next login?", "Disable")}>
              <Text style={[styles.ctaText, styles.ctaTextDanger]}>Disable profile</Text>
            </Pressable>
          </View>
        ) : null}

        {itemId === "delete-profile" ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Delete profile permanently</Text>
            <Text style={styles.helperText}>This action cannot be undone. All your content and data will be removed.</Text>
            <Text style={styles.helperText}>Enter your current password to confirm.</Text>
            <TextInput
              value={deleteAccountPassword}
              onChangeText={setDeleteAccountPassword}
              style={styles.input}
              placeholder="Current password"
              secureTextEntry
              autoCapitalize="none"
              editable={!deleteAccountBusy}
            />
            <Pressable
              style={[styles.ctaBtn, styles.ctaBtnDanger, deleteAccountBusy && styles.ctaBtnDisabled]}
              disabled={deleteAccountBusy}
              onPress={() => void onDeleteAccountPress()}
            >
              <Text style={[styles.ctaText, styles.ctaTextDanger]}>{deleteAccountBusy ? "Deleting…" : "Delete profile"}</Text>
            </Pressable>
          </View>
        ) : null}

        {![
          "personal-info",
          "username",
          "profile-type",
          "switch-account",
          "change-password",
          "two-fa",
          "regional-settings",
          "login-activity",
          "logout-all",
          "logout",
          "marketing-preferences",
          "learning-prefs",
          "export-data",
          "disable-profile",
          "delete-profile",
        ].includes(itemId) && genericCopy ? (
          <View style={styles.card}>
            <Text style={styles.summary}>{fallbackSummaries[itemId] ?? genericCopy.fallbackMessage}</Text>
            {renderRowAction(genericCopy.rowExplore)}
            <View style={styles.divider} />
            {renderRowAction(genericCopy.rowData)}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  loaderWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  topBar: {
    height: 56,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: { fontSize: 22, color: "#1A1C1C", fontWeight: "700" },
  title: { fontSize: 18, color: "#1A1C1C", fontWeight: "800" },
  content: { paddingTop: 14, paddingBottom: 28, gap: 12 },
  card: {
    marginHorizontal: 12,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "rgba(191,199,212,0.28)",
    padding: 14,
    gap: 12,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#1A1C1C" },
  summary: { fontSize: 14, color: "#334155", lineHeight: 20 },
  helperText: { fontSize: 13, color: "#64748B", lineHeight: 18 },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#1A1C1C",
  },
  segmentWrap: { flexDirection: "row", gap: 8, backgroundColor: "#F3F4F6", borderRadius: 12, padding: 4 },
  segment: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 10 },
  segmentActive: { backgroundColor: "#FFFFFF" },
  segmentText: { fontSize: 13, color: "#6B7280", fontWeight: "700" },
  segmentTextActive: { color: "#1A1C1C" },
  simpleRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  simpleRowLabel: { flex: 1, fontSize: 14, color: "#1A1C1C", fontWeight: "600" },
  simpleRowRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  simpleRowValue: { fontSize: 12, color: "#64748B", fontWeight: "500" },
  dangerText: { color: "#B91C1C" },
  toggleRow: { minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  toggleLabel: { flex: 1, fontSize: 14, color: "#1A1C1C", fontWeight: "600" },
  divider: { height: 1, backgroundColor: "#F1F5F9" },
  chevron: { color: "#94A3B8", fontSize: 20, lineHeight: 20 },
  ctaBtn: {
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EAF4FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  ctaBtnSecondary: {
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  ctaBtnDisabled: { opacity: 0.55 },
  modeRow: { flexDirection: "row", gap: 8, marginBottom: 4 },
  modeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
  },
  modeChipActive: { backgroundColor: "#0F172A" },
  modeChipText: { fontSize: 13, fontWeight: "700", color: "#64748B" },
  modeChipTextActive: { color: "#FFFFFF" },
  ctaBtnDanger: { backgroundColor: "#FEF2F2", borderColor: "#FECACA" },
  ctaText: { color: "#005EA0", fontSize: 14, fontWeight: "700" },
  ctaTextDanger: { color: "#B91C1C" },
});
