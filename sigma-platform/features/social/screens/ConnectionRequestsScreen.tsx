import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { DiscoverStackParamList, ProfileStackParamList } from "../../../navigation/types";
import {
  acceptConnectionRequest,
  cancelConnectionRequest,
  getPendingConnections,
  rejectConnectionRequest,
  type ConnectionRequestRow,
} from "../services/socialApi";

type Nav = NativeStackNavigationProp<DiscoverStackParamList & ProfileStackParamList>;

function Row({
  row,
  variant,
  onChanged,
}: {
  row: ConnectionRequestRow;
  variant: "incoming" | "outgoing";
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const peer = row.peerFullName || row.peerUserName;

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      onChanged();
    } catch {
      Alert.alert("Error", "Could not update request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.peer}>{peer}</Text>
      <Text style={styles.sub}>@{row.peerUserName}</Text>
      {variant === "incoming" ? (
        <View style={styles.actions}>
          <Pressable
            style={[styles.btn, styles.btnPrimary]}
            onPress={() => void run(() => acceptConnectionRequest(row.id))}
            disabled={busy}
          >
            <Text style={styles.btnPrimaryText}>Accept</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, styles.btnGhost]}
            onPress={() => void run(() => rejectConnectionRequest(row.id))}
            disabled={busy}
          >
            <Text style={styles.btnGhostText}>Reject</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          style={[styles.btn, styles.btnGhost, { marginTop: 10 }]}
          onPress={() => void run(() => cancelConnectionRequest(row.id))}
          disabled={busy}
        >
          <Text style={styles.btnGhostText}>Cancel request</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function ConnectionRequestsScreen() {
  const navigation = useNavigation<Nav>();
  const [incoming, setIncoming] = useState<ConnectionRequestRow[]>([]);
  const [outgoing, setOutgoing] = useState<ConnectionRequestRow[]>([]);

  const refresh = useCallback(async () => {
    try {
      const bundle = await getPendingConnections();
      setIncoming(bundle.incoming);
      setOutgoing(bundle.outgoing);
    } catch {
      setIncoming([]);
      setOutgoing([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.title}>Connection requests</Text>
        <View style={{ width: 28 }} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.section}>Incoming</Text>
        {incoming.length === 0 ? <Text style={styles.muted}>No pending invitations.</Text> : null}
        {incoming.map((r) => (
          <Row key={r.id} row={r} variant="incoming" onChanged={refresh} />
        ))}
        <Text style={[styles.section, { marginTop: 20 }]}>Outgoing</Text>
        {outgoing.length === 0 ? <Text style={styles.muted}>No outgoing requests.</Text> : null}
        {outgoing.map((r) => (
          <Row key={r.id} row={r} variant="outgoing" onChanged={refresh} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  top: {
    height: 52,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  back: { fontSize: 22, fontWeight: "700", color: "#1A1C1C" },
  title: { fontSize: 16, fontWeight: "800", color: "#1A1C1C" },
  body: { padding: 16, paddingBottom: 40 },
  section: { fontSize: 14, fontWeight: "800", color: "#0F172A", marginBottom: 8 },
  muted: { color: "#64748B", fontSize: 14, marginBottom: 8 },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 12,
    marginBottom: 10,
    backgroundColor: "#FAFAFA",
  },
  peer: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  sub: { fontSize: 13, color: "#64748B", marginTop: 2 },
  actions: { flexDirection: "row", gap: 8, marginTop: 10 },
  btn: { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  btnPrimary: { backgroundColor: "#0F172A" },
  btnPrimaryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  btnGhost: { borderWidth: 1, borderColor: "#CBD5E1", backgroundColor: "#FFFFFF" },
  btnGhostText: { color: "#334155", fontWeight: "700", fontSize: 13 },
});
