import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { SharedPostCardData } from "../utils/postShareWire";

type Props = {
  data: SharedPostCardData;
  isSent: boolean;
  failed?: boolean;
  onPressFailed?: () => void;
  onPressPost?: (postId: string) => void;
};

function truncateCaption(s: string, max = 140): string {
  const t = s.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

export function SharedPostChatCard({ data, isSent, failed, onPressFailed, onPressPost }: Props) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(288, Math.round(width * 0.7));

  const media =
    data.mediaType === "video" ? (
      <View style={[styles.mediaWrap, { width: cardWidth }]}>
        <View style={[styles.videoPlaceholder, { width: cardWidth }]}>
          <View style={styles.playCircle}>
            <Text style={styles.playTri}>▶</Text>
          </View>
          <Text style={styles.reelLabel}>Reel</Text>
        </View>
      </View>
    ) : data.imageUrl ? (
      <View style={[styles.mediaWrap, { width: cardWidth }]}>
        <Image source={{ uri: data.imageUrl }} style={[styles.mediaImage, { width: cardWidth }]} resizeMode="cover" />
      </View>
    ) : (
      <View style={[styles.mediaWrap, styles.mediaMissing, { width: cardWidth }]}>
        <Text style={styles.mediaMissingTxt}>No preview</Text>
      </View>
    );

  return (
    <View style={[styles.row, isSent ? styles.rowSent : styles.rowRecv]}>
      <Pressable
        onPress={() => {
          if (failed) {
            onPressFailed?.();
            return;
          }
          onPressPost?.(data.postId);
        }}
        style={[
          styles.card,
          { width: cardWidth },
          failed && styles.cardFailed,
          isSent && styles.cardSent,
        ]}
      >
        <View style={styles.cardHeader}>
          {data.avatarUrl ? (
            <Image source={{ uri: data.avatarUrl }} style={styles.headerAvatar} />
          ) : (
            <View style={[styles.headerAvatar, styles.headerAvatarPh]}>
              <Text style={styles.headerAvatarTxt}>{(data.username || "?").charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <Text style={styles.headerUser} numberOfLines={1}>
            {data.username || "user"}
          </Text>
          {data.verified ? (
            <View style={styles.badge}>
              <Text style={styles.badgeTxt}>✓</Text>
            </View>
          ) : null}
        </View>

        {media}

        <View style={styles.cardFooter}>
          <Text style={styles.footerText} numberOfLines={3}>
            <Text style={styles.footerUser}>{data.username || "user"} </Text>
            {truncateCaption(data.caption, 160)}
          </Text>
        </View>

        {failed ? (
          <View style={styles.failedBanner}>
            <Text style={styles.failedTxt}>Failed — tap to retry</Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    maxWidth: "100%",
  },
  rowRecv: { alignSelf: "flex-start" },
  rowSent: { alignSelf: "flex-end" },

  card: {
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    // Subtle depth (Android)
    elevation: 2,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  cardSent: {},
  cardFailed: { opacity: 0.92 },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#F1F5F9",
  },
  headerAvatar: { width: 28, height: 28, borderRadius: 14 },
  headerAvatarPh: {
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  headerAvatarTxt: { color: "#64748B", fontSize: 12, fontWeight: "800" },
  headerUser: { flex: 1, color: "#0F172A", fontSize: 13, fontWeight: "700" },
  badge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#0095F6",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeTxt: { color: "#FFFFFF", fontSize: 9, fontWeight: "900", marginTop: -1 },

  mediaWrap: { backgroundColor: "#F8FAFC" },
  mediaMissing: { height: 160, alignItems: "center", justifyContent: "center" },
  mediaMissingTxt: { color: "#94A3B8", fontSize: 13, fontWeight: "600" },
  mediaImage: { height: 280, backgroundColor: "#F8FAFC" },
  videoPlaceholder: {
    height: 280,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  playCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  playTri: { color: "#0F172A", fontSize: 20, marginLeft: 3 },
  reelLabel: { color: "#64748B", fontSize: 12, fontWeight: "700" },

  cardFooter: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#F1F5F9",
    backgroundColor: "#FFFFFF",
  },
  footerText: { color: "#475569", fontSize: 13, lineHeight: 18 },
  footerUser: { fontWeight: "800", color: "#0F172A" },

  failedBanner: {
    backgroundColor: "#FEF2F2",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#FECACA",
  },
  failedTxt: { color: "#DC2626", fontSize: 11, fontWeight: "700", textAlign: "center" },
});
