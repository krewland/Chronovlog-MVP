import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function sendCode() {
    if (!email.includes("@")) {
      Alert.alert("Enter a valid email");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    setLoading(false);
    if (error) {
      Alert.alert("Couldn't send code", error.message);
      return;
    }
    router.push({ pathname: "/(auth)/verify", params: { email } });
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Text style={styles.logo}>Chronovlog</Text>
      <Text style={styles.subtitle}>A few seconds of your day, shared with your circle.</Text>

      <TextInput
        style={styles.input}
        placeholder="you@example.com"
        placeholderTextColor="#666"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <Pressable style={styles.button} onPress={sendCode} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? "Sending…" : "Send code"}</Text>
      </Pressable>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0F", padding: 24, justifyContent: "center" },
  logo: { color: "#fff", fontSize: 34, fontWeight: "700", marginBottom: 8, textAlign: "center" },
  subtitle: { color: "#9A9AA5", fontSize: 15, textAlign: "center", marginBottom: 36 },
  input: {
    backgroundColor: "#17171D",
    color: "#fff",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 16,
  },
  button: { backgroundColor: "#fff", borderRadius: 12, paddingVertical: 15, alignItems: "center" },
  buttonText: { color: "#0B0B0F", fontSize: 16, fontWeight: "600" },
});
