import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text } from "react-native";
import { gonder } from "./api";
import { useOturum } from "./oturum";

export function useToplayabilir() {
  const { kullanici } = useOturum();
  return kullanici?.rol === "toplayici" || kullanici?.rol === "yonetici";
}

const gonderilen = new Set();

// Üç yerden de (Panel, uyarılar, harita) aynı istek ve aynı onay.
export async function toplandiBildir(kutu, sonra) {
  if (gonderilen.has(kutu.kutu_id)) return;
  gonderilen.add(kutu.kutu_id);
  try {
    const cevap = await gonder(`/kutular/${encodeURIComponent(kutu.kutu_id)}/toplandi`);
    Alert.alert(
      "Toplandı kaydedildi",
      cevap?.toplama?.durum === "dogrulandi"
        ? `${kutu.ad}: toplama doğrulandı.`
        : `${kutu.ad}: bildirim alındı. Sensör boşalmayı görünce doğrulanır.`
    );
    sonra?.();
  } catch (err) {
    // 401'de Hesap sekmesine dönülür; açık pencere kapanabilsin diye sonra(true) çağrılır.
    if (err.status === 401) sonra?.(true);
    else Alert.alert("Kaydedilemedi", err.message);
  } finally {
    gonderilen.delete(kutu.kutu_id);
  }
}

export function ToplandiDugmesi({ kutu, sonra }) {
  const gorunur = useToplayabilir();
  const [bekliyor, setBekliyor] = useState(false);
  if (!gorunur) return null;

  async function bas() {
    setBekliyor(true);
    await toplandiBildir(kutu, sonra);
    setBekliyor(false);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${kutu.ad} toplandı`}
      style={[stiller.dugme, bekliyor && stiller.pasif]}
      onPress={bas}
      disabled={bekliyor}
    >
      {bekliyor ? <ActivityIndicator color="#FFFFFF" /> : <Text style={stiller.yazi}>Toplandı</Text>}
    </Pressable>
  );
}

const stiller = StyleSheet.create({
  dugme: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: "#0F7A45",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  pasif: { opacity: 0.7 },
  yazi: { color: "#FFFFFF", fontWeight: "800", fontSize: 16 },
});
