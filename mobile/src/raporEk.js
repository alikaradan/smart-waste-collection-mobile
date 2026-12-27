import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { mesafeYazi, sureYazi, yuzdeYazi, zamanYazi } from "./metin";

// Rapor bölümünün devamı: toplamlar, veri sürekliliği, kullanılan ayarlar, tur listesi.
export function RaporEk({ rapor }) {
  const [acik, setAcik] = useState(false);
  const turlar = rapor.turlar;
  const liste = turlar?.liste || [];
  const toplam = turlar?.toplam;

  return (
    <View style={stiller.kart}>
      {toplam ? (
        <>
          <Text style={stiller.ad}>Toplam yol ve süre</Text>
          <Text style={stiller.yazi}>
            Akıllı rota: {mesafeYazi(toplam.optimize?.mesafe_m)} · {sureYazi(toplam.optimize?.sure_sn)}
          </Text>
          <Text style={stiller.yazi}>
            Her turda bütün kutular: {mesafeYazi(toplam.tum_kutular?.mesafe_m)} ·{" "}
            {sureYazi(toplam.tum_kutular?.sure_sn)}
          </Text>
        </>
      ) : null}

      {rapor.calisma_suresi?.veri_surekliligi?.map((v) => (
        <Text key={v.kutu_id} style={stiller.yazi}>
          {v.kutu_id} veri sürekliliği:{" "}
          {v.sure_yuzde == null ? v.not || "—" : `%${yuzdeYazi(v.sure_yuzde)}`}
        </Text>
      ))}

      {rapor.ayarlar ? (
        <Text style={stiller.meta}>
          Eşik %{rapor.ayarlar.esik}, tur saatleri {rapor.ayarlar.tur_saatleri?.join(", ")} ile
          hesaplandı.
        </Text>
      ) : null}
      {turlar?.uyarilar?.map((metin) => (
        <Text key={metin} style={stiller.uyari}>{metin}</Text>
      ))}

      {liste.length ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: acik }}
            style={stiller.acKapa}
            onPress={() => setAcik(!acik)}
          >
            <Text style={stiller.ad}>Tur tur verimlilik ({liste.length})</Text>
            <Text style={stiller.acKapaYazi}>{acik ? "Gizle" : "Göster"}</Text>
          </Pressable>
          {acik
            ? [...liste].reverse().map((tur) => (
                <View key={tur.zaman} style={stiller.tur}>
                  <Text style={stiller.turZaman}>{zamanYazi(tur.zaman)}</Text>
                  <Text style={stiller.meta}>
                    {tur.bos_tur
                      ? "Boş tur, toplanacak kutu yok"
                      : `${tur.toplanmali_kutular?.length ?? 0} kutu · ${mesafeYazi(
                          tur.sadece_toplanmali?.toplam_mesafe_m
                        )} · ${sureYazi(tur.sadece_toplanmali?.toplam_sure_sn)} · verimlilik %${yuzdeYazi(
                          tur.sure_verimliligi_yuzde
                        )}`}
                  </Text>
                </View>
              ))
            : null}
        </>
      ) : null}
    </View>
  );
}

const stiller = StyleSheet.create({
  kart: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 14, marginBottom: 12 },
  ad: { fontWeight: "800", color: "#0F172A" },
  yazi: { color: "#334155", marginTop: 6, fontSize: 13 },
  meta: { color: "#64748B", marginTop: 4, fontSize: 12 },
  uyari: { color: "#B45309", marginTop: 6, fontSize: 12 },
  acKapa: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  acKapaYazi: { color: "#0F7A45", fontWeight: "700" },
  tur: { paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#E2E8F0" },
  turZaman: { color: "#0F172A", fontWeight: "700", fontSize: 13 },
});
