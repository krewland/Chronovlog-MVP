import { useCallback, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "../_layout";

export default function ProfileScreen() {
  const { session } = useAuth();
  const [username, setUsername] = useState("");
  const [savedUsername, setSavedUsername] = useState("");

  const load = useCallback(async () => {
    if (!session) return;
    const { data } = await supabase.from("profiles").select("username").eq("id", session.user.id).single();
    if (data) {
      setUsername(data.username);
      setSavedUsername(data.username);
    }
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function saveUsername() {
    if (!session || !username.trim()) return;
    const { error } = await supabase
      .from("profiles")
      .update({ username: username.trim() })
      .eq("id", session.user.id);
    if (error) {
      Alert.alert("Couldn't update username", error.message);
      return;
    }
    setSavedUsername(username.trim());
    Alert.alert("Saved");
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.email}>{session?.user.email}</Text>

      <Text style={styles.label}>Username</Text>
      <TextInput style={styles.input} value={username} onChangeText={setUsername} placeholderTextColor="#666" />

      {username !== savedUsername && (
        <Pressable style={styles.button} onPress={saveUsername}>
          <Text style={styles.buttonText}>Save username</Text>
        </Pressable>
      )}

      <Pressable style={styles.signOut} onPress={signOut}>
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0F", padding: 20 },
  email: { color: "#9A9AA5", fontSize: 14, marginBottom: 24 },
  label: { color: "#fff", fontSize: 13, marginBottom: 8, opacity: 0.7 },
  input: {
    backgroundColor: "#17171D",
    color: "#fff",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 16,
  },
  button: { backgroundColor: "#fff", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginBottom: 40 },
  buttonText: { color: "#0B0B0F", fontWeight: "600" },
  signOut: { marginTop: "auto", alignItems: "center", paddingVertical: 16 },
  signOutText: { color: "#FF3B30", fontWeight: "600" },
});
