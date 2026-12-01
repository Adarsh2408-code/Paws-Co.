import React from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  Platform,
  TouchableWithoutFeedback,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelectCamera: () => void;
  onSelectLibrary: () => void;
  onRemove?: () => void;
  title?: string;
};

export default function ImagePickerModal({
  visible,
  onClose,
  onSelectCamera,
  onSelectLibrary,
  onRemove,
  title = "Profile photo",
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
              <View style={styles.handle} />
              <Text style={styles.title}>{title}</Text>

              <View style={styles.options}>
                <Pressable
                  style={styles.option}
                  onPress={() => {
                    onSelectCamera();
                    onClose();
                  }}
                >
                  <Text style={styles.optionText}>Take photo</Text>
                </Pressable>

                <Pressable
                  style={styles.option}
                  onPress={() => {
                    onSelectLibrary();
                    onClose();
                  }}
                >
                  <Text style={styles.optionText}>Choose from library</Text>
                </Pressable>

                {onRemove && (
                  <Pressable
                    style={styles.option}
                    onPress={() => {
                      onRemove();
                      onClose();
                    }}
                  >
                    <Text style={[styles.optionText, styles.destructive]}>Remove photo</Text>
                  </Pressable>
                )}

                <Pressable style={[styles.option, styles.cancel]} onPress={onClose}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E2E8F0",
    alignSelf: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
    marginBottom: 20,
  },
  options: {
    gap: 12,
  },
  option: {
    height: 56,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1E293B",
  },
  destructive: {
    color: "#DC2626",
  },
  cancel: {
    backgroundColor: "transparent",
    marginTop: 4,
  },
  cancelText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#64748B",
  },
});
