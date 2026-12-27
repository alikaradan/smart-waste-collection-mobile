import { useEffect } from "react";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { oturumSonaErinceDinle, oturumuYukle } from "../oturum";

export default function KokYerlesim() {
  useEffect(() => {
    oturumSonaErinceDinle(() => router.navigate("/hesap"));
    oturumuYukle();
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}
