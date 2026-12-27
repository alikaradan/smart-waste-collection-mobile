import { StyleSheet, Text, View } from "react-native";
import { yuzdeYazi } from "./metin";

export const yuzde = (deger) => `%${yuzdeYazi(deger)}`;
export const hizYazi = (deger) => `${yuzdeYazi(deger)} p/sa`;

// Yatay çubuk listesi: her satırda etiket, çubuk ve değer.
export function Cubuklar({ satirlar, tavan, yaz = yuzde, etiketGenislik = 28 }) {
  if (!satirlar.length) {
    return (
      <View style={stiller.bos}>
        <Text style={stiller.bosYazi}>Bu dönem için veri yok</Text>
      </View>
    );
  }
  const ust = tavan || Math.max(1, ...satirlar.map((satir) => Number(satir.deger) || 0));
  return (
    <View style={stiller.kart}>
      {satirlar.map((satir) => {
        const oran = Math.max(0, Math.min(1, Number(satir.deger || 0) / ust));
        return (
          <View key={satir.anahtar} style={stiller.satir}>
            <Text style={[stiller.etiket, { width: etiketGenislik }]}>{satir.etiket}</Text>
            <View style={stiller.iz}>
              <View style={[stiller.cubuk, { width: `${Math.round(oran * 100)}%` }]} />
            </View>
            <Text style={stiller.deger}>{satir.bos ? "—" : yaz(satir.deger)}</Text>
          </View>
        );
      })}
    </View>
  );
}

// Dikey küçük grafik. altEtiketler eksenin altına eşit aralıkla yazılır.
export function SutunGrafik({ sutunlar, tavan, altEtiketler }) {
  const ust = tavan || Math.max(1, ...sutunlar.map((s) => Number(s.deger) || 0));
  return (
    <View>
      <View style={stiller.sutunlar}>
        {sutunlar.map((s) => (
          <View key={s.anahtar} style={stiller.sutunAlani}>
            <View
              style={[
                stiller.sutun,
                {
                  height: s.deger == null ? 2 : Math.max(4, Math.round((Number(s.deger) / ust) * 64)),
                  backgroundColor: s.deger == null ? "#E2E8F0" : s.renk || "#0F7A45",
                },
              ]}
            />
          </View>
        ))}
      </View>
      <View style={stiller.eksen}>
        {altEtiketler.map((etiket, sira) => (
          <Text key={sira} style={stiller.eksenYazi}>{etiket}</Text>
        ))}
      </View>
    </View>
  );
}

const stiller = StyleSheet.create({
  bos: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, marginBottom: 12 },
  bosYazi: { color: "#64748B", fontWeight: "600" },
  kart: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 12, marginBottom: 12 },
  satir: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  etiket: { color: "#64748B", fontSize: 12 },
  iz: { flex: 1, height: 8, backgroundColor: "#E2E8F0", borderRadius: 99, overflow: "hidden" },
  cubuk: { height: "100%", borderRadius: 99, backgroundColor: "#0F7A45" },
  deger: { minWidth: 52, textAlign: "right", color: "#0F172A", fontSize: 12, fontWeight: "600" },
  sutunlar: { flexDirection: "row", alignItems: "flex-end", height: 68, gap: 2 },
  sutunAlani: { flex: 1, justifyContent: "flex-end" },
  sutun: { borderRadius: 3, width: "100%" },
  eksen: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  eksenYazi: { color: "#64748B", fontSize: 11 },
});
