import { useCallback, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet, Image, Dimensions } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useActiveCircle } from "@/lib/activeCircle";
import { LogEntry, Zip } from "@/lib/types";

const { width } = Dimensions.get("window");
const GRID_GAP = 8;
const ITEM_SIZE = (width - GRID_GAP * 3) / 2;

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export default function FeedScreen() {
  const { activeCircleId, activeCircleName } = useActiveCircle();
  const router = useRouter();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [zips, setZips] = useState<Zip[]>([]);

  const load = useCallback(async () => {
    if (!activeCircleId) return;

    const { data: logData } = await supabase
      .from("logs")
      .select("*, profiles:user_id(username, avatar_url)")
      .eq("circle_id", activeCircleId)
      .gte("created_at", startOfToday())
      .order("created_at", { ascending: false });

    setLogs(
      (logData ?? []).map((row: any) => ({
        ...row,
        author_username: row.profiles?.username,
        author_avatar_url: row.profiles?.avatar_url,
      }))
    );

    const { data: zipData } = await supabase
      .from("zips")
      .select("*, profiles:user_id(username)")
      .eq("circle_id", activeCircleId)
      .gte("created_at", startOfToday())
      .order("created_at", { ascending: false });

    setZips(
      (zipData ?? []).map((row: any) => ({
        ...row,
        author_username: row.profiles?.username,
      }))
    );
  }, [activeCircleId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!activeCircleId) {
    return (
      <View style={styles.container}>
        <Text style={styles.empty}>Pick a circle from the Circles tab to see today's Logs.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>{activeCircleName}</Text>

      {zips.length > 0 && (
        <FlatList
          horizontal
          data={zips}
          keyExtractor={(z) => z.id}
          contentContainerStyle={{ paddingHorizontal: 12, gap: 10 }}
          style={{ marginBottom: 12 }}
          renderItem={({ item }) => (
            <View style={styles.zipBubble}>
              <Image source={{ uri: item.image_url }} style={styles.zipImage} />
              <Text style={styles.zipLabel} numberOfLines={1}>
                {item.author_username}
              </Text>
            </View>
          )}
        />
      )}

      <FlatList
        data={logs}
        keyExtractor={(l) => l.id}
        numColumns={2}
        contentContainerStyle={{ padding: GRID_GAP }}
        columnWrapperStyle={{ gap: GRID_GAP }}
        ListEmptyComponent={
          <Text style={styles.empty}>No Logs yet today. Be the first to record one.</Text>
        }
        renderItem={({ item }) => (
          <Pressable
            style={[styles.gridItem, { width: ITEM_SIZE, height: ITEM_SIZE }]}
            onPress={() => router.push({ pathname: "/log/[id]", params: { id: item.id } })}
          >
            <View style={styles.gridThumbPlaceholder}>
              <Text style={styles.playIcon}>▶</Text>
            </View>
            <Text style={styles.gridLabel} numberOfLines={1}>
              {item.author_username}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0B0B0F" },
  header: { color: "#fff", fontSize: 22, fontWeight: "700", padding: 16, paddingBottom: 8 },
  empty: { color: "#666", textAlign: "center", marginTop: 60, paddingHorizontal: 32 },
  gridItem: { backgroundColor: "#17171D", borderRadius: 14, marginBottom: GRID_GAP, overflow: "hidden" },
  gridThumbPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  playIcon: { color: "#fff", fontSize: 28 },
  gridLabel: { color: "#fff", fontSize: 12, padding: 8 },
  zipBubble: { width: 64, alignItems: "center" },
  zipImage: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#17171D" },
  zipLabel: { color: "#9A9AA5", fontSize: 10, marginTop: 4, width: 60, textAlign: "center" },
});
