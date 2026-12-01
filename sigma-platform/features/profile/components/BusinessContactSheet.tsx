import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  visible: boolean;
  onClose: () => void;
  canCall: boolean;
  canEmail: boolean;
  canLocation: boolean;
  onCall: () => void;
  onEmail: () => void;
  onChat: () => void;
  onGetLocation: () => void;
};

export default function BusinessContactSheet({
  visible,
  onClose,
  canCall,
  canEmail,
  canLocation,
  onCall,
  onEmail,
  onChat,
  onGetLocation,
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <Text style={styles.title}>Contact Business</Text>
          <Text style={styles.subtitle}>Choose how you want to connect.</Text>

          <Pressable style={[styles.actionBtn, !canCall && styles.actionBtnDisabled]} onPress={onCall} disabled={!canCall}>
            <Text style={[styles.actionText, !canCall && styles.actionTextDisabled]}>Call</Text>
          </Pressable>
          <Pressable style={[styles.actionBtn, !canEmail && styles.actionBtnDisabled]} onPress={onEmail} disabled={!canEmail}>
            <Text style={[styles.actionText, !canEmail && styles.actionTextDisabled]}>Email</Text>
          </Pressable>
          <Pressable style={styles.actionBtn} onPress={onChat}>
            <Text style={styles.actionText}>Chat</Text>
          </Pressable>
          <Pressable style={[styles.actionBtn, !canLocation && styles.actionBtnDisabled]} onPress={onGetLocation} disabled={!canLocation}>
            <Text style={[styles.actionText, !canLocation && styles.actionTextDisabled]}>Get Location</Text>
          </Pressable>

          <Pressable style={styles.cancelBtn} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.4)",
    justifyContent: "flex-end",
    padding: 16,
  },
  sheet: {
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    padding: 16,
    gap: 10,
  },
  title: { fontSize: 17, fontWeight: "800", color: "#0F172A" },
  subtitle: { fontSize: 13, color: "#64748B", marginBottom: 6 },
  actionBtn: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DBEAFE",
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
  },
  actionBtnDisabled: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
  },
  actionText: { fontSize: 14, fontWeight: "700", color: "#1E40AF" },
  actionTextDisabled: { color: "#94A3B8" },
  cancelBtn: {
    marginTop: 4,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#0F172A",
    justifyContent: "center",
    alignItems: "center",
  },
  cancelText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
