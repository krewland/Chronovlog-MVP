import { useCallback, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet, TextInput, Modal, Alert } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "../_layout";
import { useActiveCircle } from "@/lib/activeCircle";
import { Circle } from "@/lib/types";

export default function CirclesScreen() {
  const { session } = useAuth();
  const { setActiveCircle } = useActiveCircle();
  const router = useRouter();
  const [circles, setCircles] = useState<Circle[]>([]);
  const [createModal, setCreateModal] = useState(false);
  const [joinModal, setJoinModal] = useState(false);
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState(false);

  const loadCircles = useCallback(async () => {
    if (!session) return;
    const { data, error } = await supabase
      .from("circle_members")
      .select("circles(*)")
      .eq("user_id", session.user.id);
    if (error) {
      console.warn(error);
      return;
    }
    const flat = (data ?? []).map((row: any) => row.circles).filter(Boolean);
    setCircles(flat);
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      loadCircles();
    }, [loadCircles])
  );

  async function createCircle() {
    if (!name.trim() || !session) return;
    setBusy(true);
    const { data: codeData } = await supabase.rpc("generate_join_code");
    const joinCodeGenerated = codeData ?? Math.random().toString(36).slice(2, 8).toUpperCase();

    const { data: circle, error } = await supabase
      .from("circles")
      .insert({ name: name.trim(), join_code: joinCodeGenerated, created_by: session.user.id })
      .select()
      .single();

    if (error || !circle) {
      setBusy(false);
      Alert.alert("Couldn't create circle", error?.message ?? "Unknown error");
      return;
    }

    await supabase.from("circle_members").insert({ circle_id: circle.id, user_id: session.user.id });

    setBusy(false);
    setCreateModal(false);
    setName("");
    loadCircles();
  }

  async function joinCircle() {
    if (!joinCode.trim() || !session) return;
    setBusy(true);

    const { data: circle, error } = await supabase
      .from("circles")
      .select("*")
      .eq("join_code", joinCode.trim().toUpperCase())
      .maybeSingle();

    if (error || !circle) {
      setBusy(false);
      Alert.alert("Circle not found", "Double-check the code and try again.");
      return;
    }

    const { error: joinError } = await supabase
      .from("circle_members")
      .insert({ circle_id: circle.id, user_id: session.user.id });

    setBusy(false);
    if (joinError && !joinError.message.includes("duplicate")) {
      Alert.alert("Couldn't join", joinError.message);
      return;
    }

    setJoinModal(false);
    setJoinCode("");
    loadCircles();
  }

  function openCircle(circle: Circle) {
    setActiveCircle(circle.id, circle.name);
    router.push("/(tabs)/feed");
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={circles}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No circles yet. Create one or join a friend's with their code.
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable style={styles.circleCard} onPress={() => openCircle(item)}>
            <Text style={styles.circleName}>{item.name}</Text>
            <Text style={styles.circleCode}>Code: {item.join_code}</Text>
          </Pressable>
        )}
      />

      <View style={styles.actionsRow}>
        <Pressable style={styles.actionButton} onPress={() => setJoinModal(true)}>
          <Text style={styles.actionText}>Join circle</Text>
        </Pressable>
        <Pressable style={[styles.actionButton, styles.actionPrimary]} onPress={() => setCreateModal(true)}>
          <Text style={[styles.actionText, styles.actionPrimaryText]}>New circle</Text>
        </Pressable>
      </View>

      <Modal visible={createModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Name your circle</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Roommates"
              placeholderTextColor="#666"
              value={name}
              onChangeText={setName}
            />
            <Pressable style={styles.button} onPress={createCircle} disabled={busy}>
              <Text style={styles.buttonText}>{busy ? "Creating…" : "Create"}</Text>
            </Pressable>
            <Pressable onPress={() => setCreateModal(false)}>
              <Text style={styles.cancel}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={joinModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Enter join code</Text>
            <TextInput
              style={styles.input}
              placeholder="ABC123"
              placeholderTextColor="#666"
              autoCapitalize="characters"
              value={joinCode}
              onChangeText={setJoinCode}
            />
            <Pressable style={styles.button} onPress={joinCircle} disabled={busy}>
              <Text style={styles.buttonText}>{busy ? "Joining…" : "Join"}</Text>
            </Pressable>
            <Pressable onPress={() => setJoinModal(false)}>
              <Text style={styles.cancel}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0F" },
  empty: { color: "#666", textAlign: "center", marginTop: 60, paddingHorizontal: 32 },
  circleCard: { backgroundColor: "#17171D", borderRadius: 14, padding: 18 },
  circleName: { color: "#fff", fontSize: 17, fontWeight: "600" },
  circleCode: { color: "#9A9AA5", marginTop: 4, fontSize: 13 },
  actionsRow: { flexDirection: "row", padding: 16, gap: 12 },
  actionButton: {
    flex: 1,
    backgroundColor: "#17171D",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  actionPrimary: { backgroundColor: "#fff" },
  actionText: { color: "#fff", fontWeight: "600" },
  actionPrimaryText: { color: "#0B0B0F" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: "#17171D", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTitle: { color: "#fff", fontSize: 18, fontWeight: "600", marginBottom: 16 },
  input: {
    backgroundColor: "#0B0B0F",
    color: "#fff",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 16,
  },
  button: { backgroundColor: "#fff", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  buttonText: { color: "#0B0B0F", fontWeight: "600" },
  cancel: { color: "#9A9AA5", textAlign: "center", marginTop: 16 },
});
