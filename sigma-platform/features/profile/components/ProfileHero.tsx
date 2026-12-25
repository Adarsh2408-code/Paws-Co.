import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import type { ProfileSummary } from "../types/profile.types";
import DiamondAvatar from "../../shared/components/DiamondAvatar";

type FollowUiState = "none" | "following" | "requested" | "pendingOutgoing" | "pendingIncoming";

type Props = {
  profile: ProfileSummary;
  isFollowing?: boolean;
  /** When set, controls follow button label; falls back to isFollowing. */
  followState?: FollowUiState;
  followBusy?: boolean;
  onPressFollow?: () => void;
  onPressMessage?: () => void;
  onPressMore?: () => void;
  onPressPosts?: () => void;
  onPressFollowers?: () => void;
  onPressFollowing?: () => void;
  onPressConnections?: () => void;
  hideActions?: boolean;
  contactLabel?: string;
  moreLabel?: string;
  /** Secondary social CTA (e.g. connect) */
  secondaryCtaLabel?: string;
  onPressSecondaryCta?: () => void;
  secondaryCtaBusy?: boolean;
};

function followCtaText(followState: FollowUiState | undefined, isFollowing: boolean | undefined, followBusy: boolean | undefined) {
  if (followBusy) return "Please wait...";
  if (followState === "following" || (followState == null && isFollowing)) return "Following";
  if (followState === "pendingOutgoing") return "Requested";
  if (followState === "pendingIncoming") return "Accept follow";
  return "Follow";
}

export default function ProfileHero({
  profile,
  isFollowing,
  followState,
  followBusy,
  onPressFollow,
  onPressMessage,
  onPressMore,
  onPressPosts,
  onPressFollowers,
  onPressFollowing,
  onPressConnections,
  hideActions,
  contactLabel = "Message",
  moreLabel = "⋯",
  secondaryCtaLabel,
  onPressSecondaryCta,
  secondaryCtaBusy,
}: Props) {
  const socials = [
    profile.websiteUrl ? { key: "web", label: "Web", url: profile.websiteUrl } : null,
    profile.linkedInUrl ? { key: "in", label: "LinkedIn", url: profile.linkedInUrl } : null,
    profile.twitterUrl ? { key: "x", label: "X", url: profile.twitterUrl } : null,
    profile.instagramUrl ? { key: "ig", label: "Instagram", url: profile.instagramUrl } : null,
  ].filter(Boolean) as { key: string; label: string; url: string }[];

  return (
    <View style={styles.wrap}>
      <View style={styles.heroCard}>
        <View style={styles.row}>
          <DiamondAvatar
            uri={profile.avatarUrl}
            size={84}
            backgroundColor="#6366F1"
            borderColor="#0095F6"
            borderWidth={2}
          />

          <View style={styles.statsGrid}>
            <Stat value={profile.posts} label="Posts" onPress={onPressPosts} />
            <Stat value={profile.followers} label="Followers" accent onPress={onPressFollowers} />
            <Stat value={profile.following} label="Following" onPress={onPressFollowing} />
            {profile.connections != null ? (
              <Stat value={profile.connections} label="Network" onPress={onPressConnections} />
            ) : null}
          </View>
        </View>

        <View style={styles.bioSection}>
          <Text style={styles.profileName}>{profile.name}</Text>
          {(profile.isVerified ||
            profile.companyVerified ||
            profile.accountType === 2 ||
            profile.accountType === 3) && (
            <View style={styles.badgeRow}>
              {profile.accountType === 2 ? (
                <View style={[styles.badge, styles.badgeCreator]}>
                  <Text style={styles.badgeText}>Creator</Text>
                </View>
              ) : null}
              {profile.accountType === 3 ? (
                <View style={[styles.badge, styles.badgeBiz]}>
                  <Text style={styles.badgeText}>Business</Text>
                </View>
              ) : null}
              {profile.isVerified ? (
                <View style={[styles.badge, styles.badgeVerified]}>
                  <Text style={styles.badgeText}>Verified</Text>
                </View>
              ) : null}
              {profile.companyVerified ? (
                <View style={[styles.badge, styles.badgeBizVerified]}>
                  <Text style={styles.badgeText}>Business verified</Text>
                </View>
              ) : null}
            </View>
          )}
          <Text style={styles.bioCopy}>{profile.bio}</Text>
          {profile.link.startsWith("@") ? (
            <Text style={styles.profileLink}>{profile.link}</Text>
          ) : (
            <Pressable onPress={() => void tryOpenUrl(profile.websiteUrl ?? profile.link)}>
              <Text style={styles.profileLink}>{profile.link}</Text>
            </Pressable>
          )}
          {socials.length > 0 ? (
            <View style={styles.socialRow}>
              {socials.map((s) => (
                <Pressable key={s.key} style={styles.socialChip} onPress={() => void tryOpenUrl(s.url)}>
                  <Text style={styles.socialChipText}>{s.label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        {!hideActions && (
          <View style={styles.actionsCol}>
            <View style={styles.actionsRow}>
              <Pressable
                style={[styles.followButton, followBusy ? styles.disabledBtn : null]}
                onPress={onPressFollow}
                disabled={followBusy}
              >
                <Text style={styles.followText}>
                  {followCtaText(followState, isFollowing, followBusy)}
                </Text>
              </Pressable>
              <Pressable style={styles.messageButton} onPress={onPressMessage}>
                <Text style={styles.messageText}>{contactLabel}</Text>
              </Pressable>
              <Pressable style={styles.plusButton} onPress={onPressMore}>
                <Text style={styles.plusText}>{moreLabel}</Text>
              </Pressable>
            </View>
            {secondaryCtaLabel && onPressSecondaryCta ? (
              <Pressable
                style={[styles.secondaryCta, secondaryCtaBusy ? styles.disabledBtn : null]}
                onPress={onPressSecondaryCta}
                disabled={secondaryCtaBusy}
              >
                <Text style={styles.secondaryCtaText}>{secondaryCtaBusy ? "Please wait…" : secondaryCtaLabel}</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}

async function tryOpenUrl(raw: string | null | undefined) {
  if (!raw || !raw.trim()) return;
  const u = raw.trim();
  const href = /^https?:\/\//i.test(u) ? u : `https://${u}`;
  try {
    await Linking.openURL(href);
  } catch {
    /* ignore */
  }
}

function Stat({ value, label, accent, onPress }: { value: string; label: string; accent?: boolean; onPress?: () => void }) {
  return (
    <Pressable style={styles.statItem} onPress={onPress}>
      <Text style={styles.statNumber}>{value}</Text>
      <Text style={accent ? styles.statLabelAccent : styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", paddingHorizontal: 16, paddingTop: 4, paddingBottom: 20 },
  heroCard: {
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#ECECEC",
    padding: 16,
    gap: 16,
  },
  row: { width: "100%", flexDirection: "row", alignItems: "center", gap: 18 },
  statsGrid: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
    columnGap: 8,
  },
  statItem: { alignItems: "center", width: "22%", minWidth: 68 },
  statNumber: { fontSize: 20, fontWeight: "800", color: "#1A1C1C" },
  statLabel: { fontSize: 12, color: "#6B7280" },
  statLabelAccent: { fontSize: 14, color: "#1E3A8A", fontWeight: "600" },
  bioSection: { gap: 6, paddingHorizontal: 2 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1 },
  badgeCreator: { backgroundColor: "#FEF3C7", borderColor: "#F59E0B" },
  badgeBiz: { backgroundColor: "#E0E7FF", borderColor: "#6366F1" },
  badgeVerified: { backgroundColor: "#DCFCE7", borderColor: "#22C55E" },
  badgeBizVerified: { backgroundColor: "#DBEAFE", borderColor: "#2563EB" },
  badgeText: { fontSize: 11, fontWeight: "800", color: "#0F172A" },
  profileName: { fontSize: 16, fontWeight: "800", color: "#1A1C1C" },
  bioCopy: { fontSize: 14, color: "#1A1C1C", lineHeight: 20 },
  profileLink: { fontSize: 13, color: "#1E3A8A", fontWeight: "700" },
  socialRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  socialChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#EEF2FF",
    borderWidth: 1,
    borderColor: "#C7D2FE",
  },
  socialChipText: { fontSize: 12, fontWeight: "700", color: "#3730A3" },
  actionsCol: { gap: 8, paddingTop: 8 },
  actionsRow: { flexDirection: "row", gap: 8 },
  secondaryCta: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#0F172A",
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  secondaryCtaText: { color: "#0F172A", fontSize: 14, fontWeight: "800" },
  followButton: { flex: 1, backgroundColor: "#0095F6", borderRadius: 12, paddingVertical: 10, alignItems: "center" },
  followText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  disabledBtn: { opacity: 0.65 },
  messageButton: { flex: 1, backgroundColor: "#F3F3F4", borderRadius: 12, paddingVertical: 10, alignItems: "center" },
  messageText: { color: "#1A1C1C", fontSize: 14, fontWeight: "600" },
  plusButton: { width: 44, backgroundColor: "#F3F3F4", borderRadius: 12, alignItems: "center", justifyContent: "center" },
  plusText: { color: "#1A1C1C", fontSize: 20, fontWeight: "700" },
});
