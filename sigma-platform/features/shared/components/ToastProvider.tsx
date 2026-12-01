import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type ToastType = "success" | "error" | "info";
type ToastPayload = { message: string; type?: ToastType };
type ToastContextValue = { showToast: (payload: ToastPayload) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  const showToast = useCallback((payload: ToastPayload) => {
    const type = payload.type ?? "info";
    setToast({ message: payload.message, type });
    setTimeout(() => setToast(null), 2200);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <View style={[styles.portal, { pointerEvents: "box-none" }]}>
          <Pressable style={[styles.toast, toast.type === "success" ? styles.success : toast.type === "error" ? styles.error : styles.info]} onPress={() => setToast(null)}>
            <Text style={styles.text}>{toast.message}</Text>
          </Pressable>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return value;
}

const styles = StyleSheet.create({
  portal: { position: "absolute", bottom: 26, left: 16, right: 16, alignItems: "center" },
  toast: { minHeight: 42, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, width: "100%" },
  text: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", textAlign: "center" },
  success: { backgroundColor: "#16A34A" },
  error: { backgroundColor: "#DC2626" },
  info: { backgroundColor: "#2563EB" },
});
