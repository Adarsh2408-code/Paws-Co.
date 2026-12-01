import { StyleSheet, TextInput, TextInputProps } from "react-native";

type Props = TextInputProps;

export default function AppInput(props: Props) {
  return (
    <TextInput
      placeholderTextColor="#707884"
      {...props}
      style={[styles.input, props.style]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    width: "100%",
    borderRadius: 12,
    backgroundColor: "#F3F3F4",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: "#1A1C1C",
  },
});
