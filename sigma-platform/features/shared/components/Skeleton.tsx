import { Animated, Easing, StyleSheet, View, Platform } from "react-native";
import { useEffect, useRef } from "react";

type Variant = "post" | "list" | "card";

type Props = {
  variant?: Variant;
  count?: number;
};

function SkeletonBlock({ style }: { style?: object }) {
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(shimmer, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer]);

  const opacity = shimmer.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.35, 0.75, 0.35],
  });

  return <Animated.View style={[styles.base, { opacity }, style]} />;
}

function PostSkeleton() {
  return (
    <View style={styles.postCard}>
      <View style={styles.row}>
        <SkeletonBlock style={styles.avatar} />
        <View style={{ flex: 1, gap: 6 }}>
          <SkeletonBlock style={styles.lineShort} />
          <SkeletonBlock style={styles.lineTiny} />
        </View>
      </View>
      <SkeletonBlock style={styles.media} />
      <SkeletonBlock style={styles.lineWide} />
      <SkeletonBlock style={styles.lineMid} />
    </View>
  );
}

function ListSkeleton() {
  return (
    <View style={styles.listItem}>
      <SkeletonBlock style={styles.avatar} />
      <View style={{ flex: 1, gap: 6 }}>
        <SkeletonBlock style={styles.lineShort} />
        <SkeletonBlock style={styles.lineMid} />
      </View>
    </View>
  );
}

function CardSkeleton() {
  return (
    <View style={styles.card}>
      <SkeletonBlock style={styles.cardMedia} />
      <SkeletonBlock style={styles.lineShort} />
      <SkeletonBlock style={styles.lineTiny} />
    </View>
  );
}

export default function Skeleton({ variant = "list", count = 1 }: Props) {
  const rows = Array.from({ length: count }, (_, idx) => idx);
  return (
    <View style={styles.wrap}>
      {rows.map((row) => (
        <View key={`${variant}-${row}`}>
          {variant === "post" ? <PostSkeleton /> : null}
          {variant === "list" ? <ListSkeleton /> : null}
          {variant === "card" ? <CardSkeleton /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  base: { backgroundColor: "#E2E8F0", borderRadius: 10 },
  postCard: { marginHorizontal: 16, padding: 12, borderRadius: 16, backgroundColor: "#FFFFFF", gap: 10, borderWidth: 1, borderColor: "#EEF2F7" },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  media: { width: "100%", height: 220, borderRadius: 14 },
  lineWide: { width: "92%", height: 12, borderRadius: 8 },
  lineMid: { width: "64%", height: 12, borderRadius: 8 },
  lineShort: { width: "45%", height: 12, borderRadius: 8 },
  lineTiny: { width: "30%", height: 10, borderRadius: 8 },
  listItem: { marginHorizontal: 16, paddingVertical: 8, flexDirection: "row", gap: 10, alignItems: "center" },
  card: { width: 164, gap: 10 },
  cardMedia: { width: "100%", aspectRatio: 1, borderRadius: 12 },
});
