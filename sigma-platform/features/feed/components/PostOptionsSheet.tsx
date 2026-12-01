import { Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  visible: boolean;
  onClose: () => void;
  /** When true, shows Delete in addition to Report & Save */
  isOwnContent: boolean;
  contentLabel: "post" | "reel";
  onEdit?: () => void;
  onDelete?: () => void;
  onReport: () => void;
  onSave: () => void;
  /** When set, shows “Remove from saved” (saved collection row id from API). */
  savedCollectionId?: number | null;
  onUnsave?: () => void;
  /** Author-only insights / analytics */
  onInsights?: () => void;
};

export default function PostOptionsSheet({
  visible,
  onClose,
  isOwnContent,
  contentLabel,
  onEdit,
  onDelete,
  onReport,
  onSave,
  savedCollectionId,
  onUnsave,
  onInsights,
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>{contentLabel === "reel" ? "Reel" : "Post"}</Text>
          {isOwnContent && onEdit ? (
            <Pressable
              style={styles.row}
              onPress={() => {
                onClose();
                onEdit();
              }}
            >
              <Text style={styles.rowText}>Edit post</Text>
            </Pressable>
          ) : null}
          {isOwnContent && onInsights ? (
            <Pressable
              style={styles.row}
              onPress={() => {
                onClose();
                onInsights();
              }}
            >
              <Text style={styles.rowText}>Insights</Text>
            </Pressable>
          ) : null}
          {isOwnContent && onDelete ? (
            <Pressable
              style={[styles.row, styles.rowDanger]}
              onPress={() => {
                onClose();
                // Alert after Modal closes — immediate Alert often never shows (Android / some web stacks).
                const delay = Platform.OS === "android" ? 320 : Platform.OS === "web" ? 50 : 80;
                setTimeout(() => onDelete(), delay);
              }}
            >
              <Text style={styles.rowDangerText}>Delete</Text>
            </Pressable>
          ) : null}
          <Pressable
            style={styles.row}
            onPress={() => {
              onClose();
              onReport();
            }}
          >
            <Text style={styles.rowText}>Report</Text>
          </Pressable>
          <Pressable
            style={styles.row}
            onPress={() => {
              onClose();
              onSave();
            }}
          >
            <Text style={styles.rowText}>Save</Text>
          </Pressable>
          {savedCollectionId != null && onUnsave ? (
            <Pressable
              style={styles.row}
              onPress={() => {
                onClose();
                onUnsave();
              }}
            >
              <Text style={styles.rowText}>Remove from saved</Text>
            </Pressable>
          ) : null}
          <View style={styles.divider} />
          <Pressable style={styles.rowLast} onPress={onClose}>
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
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  title: {
    textAlign: "center",
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
    paddingVertical: 10,
    textTransform: "capitalize",
  },
  sheet: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 28,
    paddingTop: 4,
  },
  row: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
  },
  rowDanger: { borderBottomColor: "#E2E8F0" },
  rowDangerText: { fontSize: 16, color: "#DC2626", fontWeight: "600", textAlign: "center" },
  rowText: { fontSize: 16, color: "#0F172A", fontWeight: "600", textAlign: "center" },
  divider: { height: 8, backgroundColor: "#F1F5F9" },
  rowLast: { paddingVertical: 16, paddingHorizontal: 20 },
  cancelText: { fontSize: 16, color: "#64748B", fontWeight: "600", textAlign: "center" },
});
