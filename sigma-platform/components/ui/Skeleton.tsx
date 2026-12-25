import { StyleSheet, View, type DimensionValue, type ViewStyle } from "react-native";
import { borders, colors, radii } from "../../theme/tokens";

export interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  style?: ViewStyle;
}

export function Skeleton({ width = "100%", height = 16, style }: SkeletonProps) {
  return <View style={[styles.block, { width, height }, style]} />;
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: colors.subtle,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    borderRadius: radii.sm,
  },
});
