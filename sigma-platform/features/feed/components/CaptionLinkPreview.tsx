import { useQuery } from "@tanstack/react-query";
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { fetchLinkPreview } from "../services/feedService";

const URL_RE = /(https?:\/\/[^\s]+)/i;

function firstUrl(text: string): string | null {
  const m = text.match(URL_RE);
  return m ? m[1].replace(/[),.;]+$/, "") : null;
}

type Props = {
  caption: string;
};

export default function CaptionLinkPreview({ caption }: Props) {
  const url = firstUrl(caption);
  const q = useQuery({
    queryKey: ["linkPreview", url],
    queryFn: () => fetchLinkPreview(url!),
    enabled: Boolean(url),
    staleTime: 1000 * 60 * 30,
  });

  if (!url) return null;
  if (!q.data) return null;

  const title = q.data.title || q.data.host || url;
  const sub = q.data.description;

  return (
    <Pressable
      style={styles.card}
      onPress={() => {
        void Linking.openURL(url);
      }}
    >
      {q.data.imageUrl ? (
        <Image source={{ uri: q.data.imageUrl }} style={styles.thumb} />
      ) : null}
      <View style={styles.textCol}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {sub ? (
          <Text style={styles.sub} numberOfLines={2}>
            {sub}
          </Text>
        ) : null}
        <Text style={styles.host} numberOfLines={1}>
          {q.data.host}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 10,
    flexDirection: "row",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    gap: 10,
  },
  thumb: { width: 88, height: 88, backgroundColor: "#E2E8F0" },
  textCol: { flex: 1, paddingVertical: 10, paddingRight: 10, justifyContent: "center" },
  title: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  sub: { marginTop: 4, fontSize: 12, color: "#475569", fontWeight: "500" },
  host: { marginTop: 6, fontSize: 11, color: "#64748B", fontWeight: "600" },
});
