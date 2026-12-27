import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getir } from "../api";
import { Cubuklar, hizYazi, yuzde } from "../cubuklar";

const DONEMLER = [["saatlik", "Saatlik"], ["gunluk", "Günlük"]];
const TURLER = [["profil", "Profil"], ["seri", "Seri"]];
const OLCULER = [["ortalama_doluluk", "Doluluk"], ["ortalama_dolum_hizi", "Dolum hızı"]];

export default function Analiz() {
  const kenar = useSafeAreaInsets();
  const [donem, setDonem] = useState("saatlik");
  const [tur, setTur] = useState("profil");
  const [olcu, setOlcu] = useState("ortalama_doluluk");
  const [sonuc, setSonuc] = useState({ yol: "", veriler: [], hata: "" });
  const [deneme, setDeneme] = useState(0);

  // Saatlik seri 14 günde 300'den fazla satır eder; son 2 gün gösterilir.
  const gun = donem === "saatlik" && tur === "seri" ? 2 : 14;
  const yol = `/analiz/${donem}?tur=${tur}&gun=${gun}`;

  useEffect(() => {
    let iptal = false;
    getir(yol)
      .then((cevap) => !iptal && setSonuc({ yol, veriler: cevap?.veriler || [], hata: "" }))
      .catch((err) => !iptal && setSonuc({ yol, veriler: [], hata: err.message }));
    return () => {
      iptal = true;
    };
  }, [yol, deneme]);

  const yukleniyor = sonuc.yol !== yol;
  const hizMi = olcu === "ortalama_dolum_hizi";

  return (
    <ScrollView style={stiller.ekran} contentContainerStyle={{ paddingBottom: kenar.bottom + 28 }}>
      <View style={[stiller.ust, { paddingTop: kenar.top + 8 }]}>
        <Pressable style={stiller.geri} onPress={() => router.back()} accessibilityRole="button">
          <Text style={stiller.geriYazi}>‹ Raporlar</Text>
        </Pressable>
        <Text style={stiller.baslik}>Analiz</Text>
        <Text style={stiller.alt}>Atık oluşum örüntüsü, son {gun} gün</Text>
      </View>

      <View style={stiller.govde}>
        <Secim secenekler={DONEMLER} deger={donem} sec={setDonem} />
        <Secim secenekler={TURLER} deger={tur} sec={setTur} />
        <Secim secenekler={OLCULER} deger={olcu} sec={setOlcu} />
        {yukleniyor ? (
          <ActivityIndicator color="#0F7A45" style={{ marginTop: 24 }} />
        ) : sonuc.hata ? (
          <Pressable
            onPress={() => {
              setSonuc({ yol: "", veriler: [], hata: "" });
              setDeneme(deneme + 1);
            }}
          >
            <Text style={stiller.hata}>{sonuc.hata} Yeniden denemek için dokun.</Text>
          </Pressable>
        ) : (
          <Cubuklar
            satirlar={sonuc.veriler.map((satir) => ({
              anahtar: String(satir.saat ?? satir.tarih ?? satir.gun),
              etiket: etiketYaz(satir),
              deger: satir[olcu],
              bos: satir[olcu] == null,
            }))}
            tavan={hizMi ? undefined : 100}
            yaz={hizMi ? hizYazi : yuzde}
            etiketGenislik={tur === "seri" ? 72 : 28}
          />
        )}
      </View>
    </ScrollView>
  );
}

// Profilde saat (0-23) ya da gün adı; seride "gg.aa" ve saat.
function etiketYaz(satir) {
  if (satir.gun_adi) return satir.gun_adi;
  if (typeof satir.saat === "number") return String(satir.saat).padStart(2, "0");
  const [tarih, saat] = String(satir.saat || satir.tarih).split("T");
  const [, ay, gun] = tarih.split("-");
  return saat ? `${gun}.${ay} ${saat.slice(0, 5)}` : `${gun}.${ay}`;
}

function Secim({ secenekler, deger, sec }) {
  return (
    <View style={stiller.secim}>
      {secenekler.map(([ad, etiket]) => (
        <Pressable
          key={ad}
          accessibilityRole="button"
          accessibilityState={{ selected: deger === ad }}
          style={[stiller.secenek, deger === ad && stiller.secili]}
          onPress={() => sec(ad)}
        >
          <Text style={[stiller.secenekYazi, deger === ad && stiller.seciliYazi]}>{etiket}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const stiller = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: "#F4F7F5" },
  ust: {
    backgroundColor: "#0F3D2E",
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  geri: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 16 },
  geriYazi: { color: "#A7F3D0", fontSize: 16, fontWeight: "700" },
  baslik: { color: "#FFFFFF", fontSize: 30, fontWeight: "800" },
  alt: { color: "#D1FAE5", marginTop: 6 },
  govde: { padding: 16 },
  secim: { flexDirection: "row", gap: 8, marginBottom: 8 },
  secenek: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: "#E7F0EA",
    alignItems: "center",
    justifyContent: "center",
  },
  secili: { backgroundColor: "#0F3D2E" },
  secenekYazi: { color: "#0F3D2E", fontWeight: "700" },
  seciliYazi: { color: "#FFFFFF" },
  hata: { color: "#B91C1C", fontWeight: "600", marginTop: 12 },
});
