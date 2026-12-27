import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { Redirect, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getir, gonder } from "../../api";
import { yuzdeYazi, zamanYazi } from "../../metin";
import { useOturum } from "../../oturum";
import { HIZLI, simulasyonuYaz, useSorgulama } from "../../sorgulama";

const HIZLAR = [1, 10, 30, 60, 120];

export default function SimulatorSayfasi() {
  const { kullanici, yukleniyor } = useOturum();
  if (yukleniyor) return null;
  if (kullanici?.rol !== "yonetici") return <Redirect href="/hesap" />;
  return <Simulator />;
}

function Simulator() {
  const kenar = useSafeAreaInsets();
  const [durum, setDurum] = useState(null);
  const [hata, setHata] = useState("");
  const [hiz, setHiz] = useState(60);
  const [otomatikTur, setOtomatikTur] = useState(true);
  const [islem, setIslem] = useState("");

  const uygula = useCallback((cevap) => {
    setDurum(cevap);
    setHata("");
    simulasyonuYaz(cevap?.calisiyor);
  }, []);

  const yukle = useCallback(async () => {
    try {
      uygula(await getir("/simulator"));
    } catch (err) {
      setHata(err.message);
    }
  }, [uygula]);

  useSorgulama(yukle, HIZLI);

  async function yap(ad, istek) {
    setIslem(ad);
    try {
      await istek();
    } catch (err) {
      if (err.status !== 401) Alert.alert("İşlem yapılamadı", err.message);
    }
    await yukle();
    setIslem("");
  }

  const baslat = () =>
    yap("baslat", async () =>
      uygula(await gonder("/simulator/baslat", { hiz, otomatik_tur: otomatikTur }))
    );
  const durdur = () => yap("durdur", async () => uygula(await gonder("/simulator/durdur")));
  const tur = () =>
    yap("tur", async () => {
      const cevap = await gonder("/simulator/tur");
      Alert.alert("Tur tamamlandı", `${cevap?.toplanan?.length ?? 0} sanal kutu boşaltıldı.`);
    });
  const yenile = () =>
    Alert.alert(
      "Sanal veri yenilensin mi?",
      "Sanal kutuların bütün ölçümleri silinip son 14 gün yeniden üretilir. Web paneli de etkilenir.",
      [
        { text: "Vazgeç", style: "cancel" },
        {
          text: "Yenile",
          style: "destructive",
          onPress: () =>
            yap("gecmis", async () => {
              const cevap = await gonder("/simulator/gecmis");
              Alert.alert("Veri yenilendi", `${cevap?.yazilan ?? 0} ölçüm üretildi.`);
            }),
        },
      ]
    );

  const calisiyor = !!durum?.calisiyor;

  return (
    <ScrollView style={stiller.ekran} contentContainerStyle={{ paddingBottom: kenar.bottom + 28 }}>
      <View style={[stiller.ust, { paddingTop: kenar.top + 8 }]}>
        <Pressable style={stiller.geri} onPress={() => router.back()} accessibilityRole="button">
          <Text style={stiller.geriYazi}>‹ Hesap</Text>
        </Pressable>
        <Text style={stiller.baslik}>Simülatör</Text>
      </View>

      <View style={stiller.govde}>
        {hata ? <Text style={stiller.hata}>{hata}</Text> : null}
        {!durum && !hata ? <ActivityIndicator color="#0F7A45" style={{ marginTop: 24 }} /> : null}
        {durum ? (
          <View style={stiller.kart}>
            <Text style={[stiller.durum, { color: calisiyor ? "#0F7A45" : "#64748B" }]}>
              {calisiyor ? `Çalışıyor · hız ${durum.hiz}` : "Durdu"}
            </Text>
            {calisiyor ? (
              <>
                <Text style={stiller.meta}>Simülasyon saati: {zamanYazi(durum.sim_saati)}</Text>
                <Text style={stiller.meta}>
                  Otomatik durma: {durum.otomatik_durma ? zamanYazi(durum.otomatik_durma) : "yok"}
                </Text>
                <Text style={stiller.meta}>Otomatik tur: {durum.otomatik_tur ? "açık" : "kapalı"}</Text>
                <Dugme yazi="Durdur" renk="#B91C1C" islem={islem} ad="durdur" onPress={durdur} />
                <Dugme yazi="Toplama turu yap" islem={islem} ad="tur" onPress={tur} />
              </>
            ) : (
              <>
                <Text style={stiller.meta}>Hız</Text>
                <View style={stiller.hizlar}>
                  {HIZLAR.map((deger) => (
                    <Pressable
                      key={deger}
                      accessibilityRole="button"
                      accessibilityState={{ selected: hiz === deger }}
                      style={[stiller.hiz, hiz === deger && stiller.hizSecili]}
                      onPress={() => setHiz(deger)}
                    >
                      <Text style={[stiller.hizYazi, hiz === deger && stiller.hizYaziSecili]}>{deger}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={stiller.anahtar}>
                  <Text style={stiller.meta}>Tur saatlerinde otomatik topla</Text>
                  <Switch value={otomatikTur} onValueChange={setOtomatikTur} trackColor={{ true: "#0F7A45" }} />
                </View>
                <Dugme yazi="Başlat" islem={islem} ad="baslat" onPress={baslat} />
              </>
            )}
          </View>
        ) : null}

        {calisiyor ? (
          <View style={stiller.kart}>
            <Text style={stiller.durum}>Sanal kutular</Text>
            {Object.entries(durum.kutular || {}).map(([id, doluluk]) => (
              <View key={id} style={stiller.kutu}>
                <Text style={stiller.meta}>{id}</Text>
                <Text style={stiller.kutuDeger}>%{yuzdeYazi(doluluk)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {durum ? (
          <View style={stiller.kart}>
            <Text style={stiller.meta}>Gösterimden sonra analizler bozulmasın diye veriyi yenile.</Text>
            <Dugme yazi="Sanal veriyi yenile" renk="#475569" islem={islem} ad="gecmis" onPress={yenile} />
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

function Dugme({ yazi, renk = "#0F3D2E", islem, ad, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      style={[stiller.dugme, { backgroundColor: renk }, islem && stiller.pasif]}
      onPress={onPress}
      disabled={!!islem}
    >
      {islem === ad ? <ActivityIndicator color="#FFFFFF" /> : <Text style={stiller.dugmeYazi}>{yazi}</Text>}
    </Pressable>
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
  govde: { padding: 16 },
  kart: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, marginBottom: 12 },
  durum: { fontSize: 18, fontWeight: "800", color: "#0F172A", marginBottom: 4 },
  meta: { color: "#475569", marginTop: 4 },
  hata: { color: "#B91C1C", fontWeight: "600", marginBottom: 8 },
  hizlar: { flexDirection: "row", gap: 8, marginTop: 8 },
  hiz: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: "#E7F0EA",
    alignItems: "center",
    justifyContent: "center",
  },
  hizSecili: { backgroundColor: "#0F3D2E" },
  hizYazi: { color: "#0F3D2E", fontWeight: "700" },
  hizYaziSecili: { color: "#FFFFFF" },
  anahtar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 },
  kutu: { flexDirection: "row", justifyContent: "space-between" },
  kutuDeger: { color: "#0F172A", fontWeight: "700", marginTop: 4 },
  dugme: { minHeight: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 12 },
  dugmeYazi: { color: "#FFFFFF", fontWeight: "800", fontSize: 16 },
  pasif: { opacity: 0.7 },
});
