import { Image, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { DiscoverItem } from "../types/discover.types";

const GAP = 8;
const H_PAD = 16;

type Props = {
  items: DiscoverItem[];
};

export default function DiscoverGrid({ items }: Props) {
  const { width: screenW } = useWindowDimensions();
  const inner = screenW - H_PAD * 2;
  const cell = (inner - GAP * 2) / 3;
  const wide = cell * 2 + GAP;

  return (
    <View style={styles.grid}>
      {items.map((item) => {
        const tileW = item.large ? wide : cell;
        return (
          <Pressable
            key={item.id}
            style={({ pressed }) => [
              styles.tile,
              { width: tileW, height: tileW },
              pressed && styles.tilePressed,
              Platform.OS === "ios"
                ? styles.tileShadowIos
                : Platform.OS === "android"
                  ? styles.tileShadowAndroid
                  : styles.tileShadowWeb,
            ]}
          >
            <Image source={{ uri: item.image }} style={styles.image} />
            <LinearGradient
              colors={["transparent", "rgba(15, 23, 42, 0.88)"]}
              locations={[0.35, 1]}
              style={styles.gradient}
            />
            {(item.title || item.subtitle) && (
              <View style={styles.caption}>
                {item.title ? <Text style={styles.title}>{item.title}</Text> : null}
                {item.subtitle ? <Text style={styles.subtitle}>{item.subtitle}</Text> : null}
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
    paddingHorizontal: H_PAD,
    paddingTop: 4,
  },
  tile: {
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#EEF2F6",
  },
  tilePressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  tileShadowIos: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  tileShadowWeb: {
    boxShadow: "0px 4px 10px rgba(15, 23, 42, 0.12)",
  },
  tileShadowAndroid: {
    elevation: 4,
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  gradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "52%",
  },
  caption: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 10,
    gap: 2,
  },
  title: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.72)",
  },
});
