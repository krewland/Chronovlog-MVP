import { useCallback, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, FlatList, KeyboardAvoidingView, Platform } from "react-native";
import { useLocalSearchParams, useFocusEffect, Stack } from "expo-router";
import { Video, ResizeMode } from "expo-av";
import { supabase } from "@/lib/supabase";
import { useAuth } from "../_layout";
import { LogEntry, Comment } from "@/lib/types";

export default function LogDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [log, setLog] = useState<LogEntry | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");

  const load = useCallback(async () => {
    const { data: logData } = await supabase
      .from("logs")
      .select("*, profiles:user_id(username)")
      .eq("id", id)
      .single();
    if (logData) {
      setLog({ ...logData, author_username: logData.profiles?.username });
    }

    const { data: commentData } = await supabase
      .from("comments")
      .select("*, profiles:user_id(username)")
      .eq("log_id", id)
      .order("created_at", { ascending: true });

    setComments(
      (commentData ?? []).map((row: any) => ({ ...row, author_username: row.profiles?.username }))
    );
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function postComment() {
    if (!text.trim() || !session || !id) return;
    const body = text.trim();
    setText("");
    const { error } = await supabase.from("comments").insert({ log_id: id, user_id: session.user.id, body });
    if (!error) load();
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: log?.author_username ?? "Log", headerStyle: { backgroundColor: "#0B0B0F" }, headerTintColor: "#fff" }} />

      {log && <VideoBlock uri={log.video_url} />}

      <FlatList
        data={comments}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => (
          <View style={styles.commentRow}>
            <Text style={styles.commentAuthor}>{item.author_username}</Text>
            <Text style={styles.commentBody}>{item.body}</Text>
          </View>
        )}
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Add a comment…"
          placeholderTextColor="#666"
          value={text}
          onChangeText={setText}
        />
        <Pressable style={styles.sendButton} onPress={postComment}>
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function VideoBlock({ uri }: { uri: string }) {
  return (
    <Video
      source={{ uri }}
      style={styles.video}
      resizeMode={ResizeMode.COVER}
      isLooping
      shouldPlay
      useNativeControls={false}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0F" },
  video: { width: "100%", aspectRatio: 9 / 12, backgroundColor: "#000" },
  commentRow: { flexDirection: "row", gap: 8 },
  commentAuthor: { color: "#fff", fontWeight: "600" },
  commentBody: { color: "#ccc", flexShrink: 1 },
  inputRow: { flexDirection: "row", padding: 12, gap: 10, borderTopWidth: 1, borderTopColor: "#1F1F26" },
  input: {
    flex: 1,
    backgroundColor: "#17171D",
    color: "#fff",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  sendButton: { justifyContent: "center", paddingHorizontal: 14 },
  sendText: { color: "#fff", fontWeight: "600" },
});
