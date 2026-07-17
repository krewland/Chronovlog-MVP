import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";

export default function VerifyScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function verify() {
    setLoading(true);
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: "email",
    });
    setLoading(false);
    if (error) {
      Alert.alert("Invalid code", error.message);
      return;
    }
    router.replace("/(tabs)/circles");
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Check your email</Text>
      <Text style={styles.subtitle}>Enter the 6-digit code we sent to {email}</Text>

      <TextInput
        style={styles.input}
        placeholder="123456"
        placeholderTextColor="#666"
        keyboardType="number-pad"
        value={code}
        onChangeText={setCode}
        maxLength={6}
      />

      <Pressable style={styles.button} onPress={verify} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? "Verifying…" : "Verify"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0F", padding: 24, justifyContent: "center" },
  title: { color: "#fff", fontSize: 26, fontWeight: "700", marginBottom: 8, textAlign: "center" },
  subtitle: { color: "#9A9AA5", fontSize: 15, textAlign: "center", marginBottom: 36 },
  input: {
    backgroundColor: "#17171D",
    color: "#fff",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 20,
    letterSpacing: 6,
    textAlign: "center",
    marginBottom: 16,
  },
  button: { backgroundColor: "#fff", borderRadius: 12, paddingVertical: 15, alignItems: "center" },
  buttonText: { color: "#0B0B0F", fontSize: 16, fontWeight: "600" },
});
