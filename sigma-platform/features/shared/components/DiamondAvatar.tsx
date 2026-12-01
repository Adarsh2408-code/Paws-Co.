import { Image, StyleSheet, View } from "react-native";

type Props = {
  uri?: string | null;
  size: number;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
};

export default function DiamondAvatar({
  uri,
  size,
  backgroundColor = "#E5E7EB",
  borderColor = "transparent",
  borderWidth = 0,
}: Props) {
  const shapeRadius = Math.max(8, Math.floor(size * 0.24));
  const imageScale = 1.42;

  return (
    <View
      style={[
        styles.outer,
        {
          width: size,
          height: size,
          borderRadius: shapeRadius,
          backgroundColor,
          borderColor,
          borderWidth,
        },
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={[
            styles.image,
            {
              transform: [{ rotate: "-45deg" }, { scale: imageScale }],
            },
          ]}
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            {
              transform: [{ rotate: "-45deg" }, { scale: imageScale }],
              backgroundColor,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    overflow: "hidden",
    transform: [{ rotate: "45deg" }],
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    width: "100%",
    height: "100%",
  },
});
