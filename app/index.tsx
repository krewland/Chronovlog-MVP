import { View, ActivityIndicator } from "react-native";

// This screen renders for an instant while app/_layout.tsx decides whether
// to redirect to (auth)/login or (tabs)/circles based on session state.
export default function Index() {
  return (
    <View style={{ flex: 1, backgroundColor: "#0B0B0F", alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color="#fff" />
    </View>
  );
}
