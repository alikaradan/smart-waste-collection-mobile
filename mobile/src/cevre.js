import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SENARYO_ETIKET, sayiYazi } from "./metin";

export function CevreVeMaliyet({ veri, gun }) {
  const [acik, setAcik] = useState(false);
  const senaryolar = Object.keys(SENARYO_ETIKET).filter((ad) => veri.senaryolar?.[ad]);

  return (
    <View>
      {veri.uyarilar?.map((metin) => (
        <Text key={metin} style={stiller.uyari}>{metin}</Text>
      ))}
      {senaryolar.map((ad) => (
        <Senaryo key={ad} ad={SENARYO_ETIKET[ad]} s={veri.senaryolar[ad]} gun={gun} />
      ))}
      <View style={stiller.kart}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: acik }}
          style={stiller.acKapa}
          onPress={() => setAcik(!acik)}
        >
          <Text style={stiller.ad}>Varsayımlar ve notlar</Text>
          <Text style={stiller.acKapaYazi}>{acik ? "Gizle" : "Göster"}</Text>
        </Pressable>
        {acik ? (
          <>
            {veri.notlar?.map((metin) => (
              <Text key={metin} style={stiller.not}>{metin}</Text>
            ))}
            {veri.varsayimlar?.map((v) => (
              <View key={v.ad} style={stiller.varsayim}>
                <Text style={stiller.deger}>
                  {v.ad}: {typeof v.deger === "number" ? sayiYazi(v.deger, 3) : v.deger} {v.birim}
                </Text>
                <Text style={stiller.meta}>{v.kaynak}</Text>
              </View>
            ))}
          </>
        ) : null}
      </View>
    </View>
  );
}

function Senaryo({ ad, s, gun }) {
  const elektrikli = s.enerji_kwh != null;
  const satirlar = [
    ["Yol", "km", "km", 2],
    elektrikli ? ["Enerji", "enerji_kwh", "kWh", 2] : ["Yakıt", "yakit_l", "L", 2],
    ["CO₂e", "co2e_kg", "kg", 2],
    ["Maliyet", "maliyet_tl", "TL", 2],
  ];
  return (
    <View style={stiller.kart}>
      <Text style={stiller.ad}>{ad}</Text>
      <Text style={stiller.meta}>{s.arac}</Text>
      <View style={stiller.satir}>
        <Text style={stiller.etiket} />
        <Text style={stiller.sutun}>{gun} gün</Text>
        <Text style={stiller.sutun}>Yıllık</Text>
      </View>
      {satirlar.map(([etiket, alan, birim, basamak]) => (
        <View key={alan} style={stiller.satir}>
          <Text style={stiller.etiket}>{etiket} ({birim})</Text>
          <Text style={[stiller.sutun, stiller.deger]}>{sayiYazi(s[alan], basamak)}</Text>
          <Text style={[stiller.sutun, stiller.deger]}>{sayiYazi(s.yillik?.[alan], basamak)}</Text>
        </View>
      ))}
      {s.tasarruf ? (
        <Text style={stiller.tasarruf}>
          Mevcuda göre tasarruf: CO₂e %{sayiYazi(s.tasarruf.co2e_yuzde, 1)} · maliyet %
          {sayiYazi(s.tasarruf.maliyet_yuzde, 1)}
        </Text>
      ) : null}
    </View>
  );
}

const stiller = StyleSheet.create({
  kart: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 14, marginBottom: 12 },
  ad: { fontWeight: "800", color: "#0F172A", fontSize: 16 },
  meta: { color: "#64748B", fontSize: 12, marginTop: 2 },
  satir: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  etiket: { flex: 1.3, color: "#475569" },
  sutun: { flex: 1, textAlign: "right", color: "#64748B", fontSize: 13 },
  deger: { color: "#0F172A", fontWeight: "700" },
  tasarruf: { color: "#0F7A45", fontWeight: "700", marginTop: 10 },
  uyari: { color: "#B45309", fontWeight: "600", marginBottom: 8 },
  acKapa: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  acKapaYazi: { color: "#0F7A45", fontWeight: "700" },
  not: { color: "#475569", marginTop: 8, fontSize: 13 },
  varsayim: { marginTop: 10 },
});
