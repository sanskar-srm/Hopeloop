import "./global.css"
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ animation: "none" }} />
      {/* <Stack.Screen name="(auth)" options={{ animationEnabled: false }} /> */}
      
    </Stack>
  );
}