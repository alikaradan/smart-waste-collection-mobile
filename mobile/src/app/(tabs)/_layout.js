import { useCallback } from "react";
import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { getir } from "../../api";
import { useUyariSayisi, uyariSayisiniYaz } from "../../uyariSayaci";
import { useAralikla, useSimulasyonTakibi, useSorguAraligi } from "../../sorgulama";
import { useOturum } from "../../oturum";

export default function Sekmeler() {
  const uyariSayisi = useUyariSayisi();

  const { kullanici } = useOturum();
  useSimulasyonTakibi(kullanici?.rol === "yonetici");

  const rozetiYenile = useCallback(async () => {
    const liste = await getir("/uyarilar");
    uyariSayisiniYaz(Array.isArray(liste) ? liste.length : 0);
  }, []);
  useAralikla(rozetiYenile, useSorguAraligi());

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#0F7A45",
        tabBarInactiveTintColor: "#64748B",
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: "#E2E8F0",
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Panel",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="view-dashboard-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="harita"
        options={{
          title: "Harita",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="map-marker-path" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="raporlar"
        options={{
          title: "Raporlar",
          tabBarBadge: uyariSayisi > 0 ? uyariSayisi : undefined,
          tabBarBadgeStyle: { backgroundColor: "#DC2626", color: "#FFFFFF", fontSize: 11 },
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="bell-alert-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="hesap"
        options={{
          title: "Hesap",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-circle-outline" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
