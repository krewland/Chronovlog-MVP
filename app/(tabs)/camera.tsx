import { useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert, ActivityIndicator } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as FileSystem from "expo-file-system";
import { useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "../_layout";
import { useActiveCircle } from "@/lib/activeCircle";

const MAX_LOG_SECONDS = 4;

type Mode = "log" | "zip";

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [mode, setMode] = useState<Mode>("log");
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { session } = useAuth();
  const { activeCircleId, activeCircleName } = useActiveCircle();
  const router = useRouter();

  if (!permission) return <View style={styles.container} />;

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>Chronovlog needs camera access to record Logs and Zips.</Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant permission</Text>
        </Pressable>
      </View>
    );
  }

  if (!activeCircleId) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>Pick a circle first from the Circles tab.</Text>
      </View>
    );
  }

  async function uploadLog(uri: string, durationSeconds: number) {
    if (!session) return;
    setUploading(true);
    try {
      const fileExt = uri.split(".").pop() || "mov";
      const path = `${session.user.id}/${Date.now()}.${fileExt}`;
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

      const { error: uploadError } = await supabase.storage.from("logs").upload(path, bytes, {
        contentType: `video/${fileExt}`,
        upsert: false,
      });
      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from("logs").getPublicUrl(path);

      const { error: insertError } = await supabase.from("logs").insert({
        circle_id: activeCircleId,
        user_id: session.user.id,
        video_url: publicUrlData.publicUrl,
        duration_seconds: durationSeconds,
      });
      if (insertError) throw insertError;

      router.push("/(tabs)/feed");
    } catch (err: any) {
      Alert.alert("Upload failed", err.message ?? "Something went wrong");
    } finally {
      setUploading(false);
    }
  }

  async function uploadZip(uri: string) {
    if (!session) return;
    setUploading(true);
    try {
      const path = `${session.user.id}/${Date.now()}.jpg`;
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

      const { error: uploadError } = await supabase.storage.from("zips").upload(path, bytes, {
        contentType: "image/jpeg",
        upsert: false,
      });
      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from("zips").getPublicUrl(path);

      const { error: insertError } = await supabase.from("zips").insert({
        circle_id: activeCircleId,
        user_id: session.user.id,
        image_url: publicUrlData.publicUrl,
      });
      if (insertError) throw insertError;

      router.push("/(tabs)/feed");
    } catch (err: any) {
      Alert.alert("Upload failed", err.message ?? "Something went wrong");
    } finally {
      setUploading(false);
    }
  }

  async function handlePressIn() {
    if (mode !== "log" || !cameraRef.current) return;
    setRecording(true);
    try {
      const video = await cameraRef.current.recordAsync({ maxDuration: MAX_LOG_SECONDS });
      if (video?.uri) await uploadLog(video.uri, MAX_LOG_SECONDS);
    } catch (err) {
      // recording was likely stopped manually; ignore
    } finally {
      setRecording(false);
    }
  }

  function handlePressOut() {
    if (mode === "log" && recording && cameraRef.current) {
      cameraRef.current.stopRecording();
    }
  }

  async function handleZipCapture() {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
    if (photo?.uri) await uploadZip(photo.uri);
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing="back" mode={mode === "log" ? "video" : "picture"} />

      <View style={styles.overlay}>
        <Text style={styles.circleLabel}>{activeCircleName}</Text>

        <View style={styles.modeSwitch}>
          <Pressable onPress={() => setMode("log")}>
            <Text style={[styles.modeText, mode === "log" && styles.modeTextActive]}>LOG</Text>
          </Pressable>
          <Pressable onPress={() => setMode("zip")}>
            <Text style={[styles.modeText, mode === "zip" && styles.modeTextActive]}>ZIP</Text>
          </Pressable>
        </View>

        {uploading ? (
          <ActivityIndicator color="#fff" size="large" />
        ) : mode === "log" ? (
          <Pressable
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            style={[styles.shutter, recording && styles.shutterRecording]}
          />
        ) : (
          <Pressable onPress={handleZipCapture} style={styles.shutter} />
        )}

        <Text style={styles.hint}>
          {mode === "log" ? `Hold to record (up to ${MAX_LOG_SECONDS}s)` : "Tap to capture a Zip"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  camera: { flex: 1 },
  overlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingBottom: 40,
    paddingTop: 20,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  circleLabel: { color: "#fff", fontSize: 14, marginBottom: 10, opacity: 0.8 },
  modeSwitch: { flexDirection: "row", gap: 24, marginBottom: 20 },
  modeText: { color: "#888", fontSize: 15, fontWeight: "700", letterSpacing: 1 },
  modeTextActive: { color: "#fff" },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 5,
    borderColor: "#fff",
    backgroundColor: "transparent",
  },
  shutterRecording: { backgroundColor: "#FF3B30", borderColor: "#FF3B30" },
  hint: { color: "#ccc", fontSize: 12, marginTop: 14 },
  empty: { color: "#666", textAlign: "center", marginTop: 60, paddingHorizontal: 32 },
  button: { backgroundColor: "#fff", borderRadius: 12, paddingVertical: 14, marginHorizontal: 40, marginTop: 20, alignItems: "center" },
  buttonText: { color: "#0B0B0F", fontWeight: "600" },
});
