import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

type EditValues = {
  content: string;
  location: string;
  hashtags: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  initialContent: string;
  initialLocation?: string;
  /** Raw hashtags line (without forcing into caption). */
  initialHashtags?: string;
  onSave: (values: EditValues) => Promise<void>;
};

export default function EditPostSheet({
  visible,
  onClose,
  initialContent,
  initialLocation,
  initialHashtags = "",
  onSave,
}: Props) {
  const [content, setContent] = useState(initialContent);
  const [location, setLocation] = useState(initialLocation ?? "");
  const [hashtags, setHashtags] = useState(initialHashtags);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setContent(initialContent);
    setLocation(initialLocation ?? "");
    setHashtags(initialHashtags);
    setError(null);
  }, [initialContent, initialLocation, initialHashtags, visible]);

  const canSave = useMemo(() => {
    return (
      !submitting &&
      (content.trim().length > 0 || location.trim().length > 0 || hashtags.trim().length > 0)
    );
  }, [content, location, hashtags, submitting]);

  const handleSave = async () => {
    if (!canSave) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSave({ content, location, hashtags: hashtags.trim() });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update post right now.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>Edit Post</Text>
          <View style={styles.section}>
            <Text style={styles.label}>Text content</Text>
            <TextInput
              value={content}
              onChangeText={setContent}
              style={[styles.input, styles.multiline]}
              placeholder="Update your caption..."
              placeholderTextColor="#94A3B8"
              multiline
              textAlignVertical="top"
            />
          </View>
          <View style={styles.section}>
            <Text style={styles.label}>Location tag</Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              style={styles.input}
              placeholder="Add location"
              placeholderTextColor="#94A3B8"
            />
          </View>
          <View style={styles.section}>
            <Text style={styles.label}>Hashtags</Text>
            <TextInput
              value={hashtags}
              onChangeText={setHashtags}
              style={styles.input}
              placeholder="#design #sigma"
              placeholderTextColor="#94A3B8"
            />
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={onClose} disabled={submitting}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]} onPress={() => void handleSave()} disabled={!canSave}>
              {submitting ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text style={styles.saveText}>Save</Text>}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  sheet: {
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    padding: 16,
    gap: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  section: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#475569",
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#0F172A",
  },
  multiline: {
    minHeight: 120,
  },
  error: {
    fontSize: 12,
    color: "#DC2626",
    fontWeight: "600",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#E2E8F0",
  },
  cancelText: {
    color: "#334155",
    fontWeight: "700",
  },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    minWidth: 72,
    alignItems: "center",
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
});
