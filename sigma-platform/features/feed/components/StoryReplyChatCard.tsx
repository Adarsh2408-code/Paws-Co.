import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { StoryReplyCardData } from "../utils/postShareWire";

type Props = {
  data: StoryReplyCardData;
  isSent: boolean;
  failed?: boolean;
  onPressFailed?: () => void;
};

export function StoryReplyChatCard({ data, isSent, failed, onPressFailed }: Props) {
  return (
    <Pressable
      onPress={() => failed && onPressFailed?.()}
      style={[
        styles.wrap,
        isSent ? styles.sentWrap : styles.receivedWrap,
        failed && styles.failedWrap,
      ]}
    >
      <View style={styles.previewRow}>
        <View style={styles.previewTextCol}>
          <Text style={styles.previewTitle} numberOfLines={1}>
            {data.replierName} · Status
          </Text>
          <Text style={styles.previewCaption} numberOfLines={2}>
            {data.storyCaption ?? "Status update"}
          </Text>
        </View>
        {data.storyMediaUrl ? (
          <Image source={{ uri: data.storyMediaUrl }} style={styles.thumb} />
        ) : null}
      </View>

      <Text style={styles.replyText}>{data.replyText}</Text>

      {failed ? (
        <Text style={styles.failedTxt}>Failed — tap to retry</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#D9DDE3",
    backgroundColor: "#FFFFFF",
    minWidth: 230,
  },
  sentWrap: {
    alignSelf: "flex-end",
  },
  receivedWrap: {
    alignSelf: "flex-start",
  },
  failedWrap: {
    borderColor: "#FCA5A5",
    backgroundColor: "#FEF2F2",
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "stretch",
    borderBottomWidth: 1,
    borderBottomColor: "#ECEFF3",
    backgroundColor: "#F8FAFC",
  },
  previewTextCol: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#84CC16",
    gap: 4,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#65A30D",
  },
  previewCaption: {
    fontSize: 12,
    color: "#374151",
    lineHeight: 16,
  },
  thumb: {
    width: 70,
    height: 70,
    backgroundColor: "#E5E7EB",
  },
  replyText: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    lineHeight: 20,
    color: "#111827",
  },
  failedTxt: {
    paddingHorizontal: 10,
    paddingBottom: 8,
    color: "#DC2626",
    fontSize: 11,
    fontWeight: "600",
  },
});
