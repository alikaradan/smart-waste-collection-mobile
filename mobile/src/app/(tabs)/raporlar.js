import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getir } from "../../api";
import { KutuSatiri } from "../../bilesenler";
import { yuzdeYazi } from "../../metin";
import { Cubuklar } from "../../cubuklar";
import { RaporEk } from "../../raporEk";
import { uyariSayisiniYaz } from "../../uyariSayaci";
import { CevreVeMaliyet } from "../../cevre";
import { useSorgulama, useSorguAraligi } from "../../sorgulama";
import { ToplandiDugmesi } from "../../toplandi";

const BOS = {
  uyarilar: [],
  ayarlar: null,
  rapor: null,
  hiz: null,
  gunluk: null,
  saatlik: null,
};

export default function Raporlar() {
  const kenar = useSafeAreaInsets();
  const [veri, setVeri] = useState(BOS);
  const [hatalar, setHatalar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(async (elle) => {
    if (elle) setYenileniyor(true);
    const istekler = [
      ["uyarilar", "/uyarilar"],
      ["ayarlar", "/ayarlar"],
      ["rapor", "/rapor?gun=14&detay=true"],
      ["hiz", "/analiz/dolum-hizi?gun=14"],
      ["gunluk", "/analiz/gunluk?tur=profil&gun=14"],
      ["saatlik", "/analiz/saatlik?tur=profil&gun=14"],
    ];
    const sonuclar = await Promise.allSettled(istekler.map(([, yol]) => getir(yol)));
    const sonraki = { ...BOS };
    const sorunlar = [];
    sonuclar.forEach((sonuc, indeks) => {
      const ad = istekler[indeks][0];
      if (sonuc.status === "fulfilled") sonraki[ad] = sonuc.value;
      else sorunlar.push(sonuc.reason?.message || `${ad} alınamadı`);
    });
    if (Array.isArray(sonraki.uyarilar)) uyariSayisiniYaz(sonraki.uyarilar.length);
    setVeri(sonraki);
    setHatalar(sorunlar);
    setYukleniyor(false);
    if (elle) setYenileniyor(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      yukle();
    }, [yukle])
  );

  const uyarilariYenile = useCallback(async () => {
    const liste = await getir("/uyarilar");
    if (!Array.isArray(liste)) return;
    uyariSayisiniYaz(liste.length);
    setVeri((onceki) => ({ ...onceki, uyarilar: liste }));
  }, []);

  useSorgulama(uyarilariYenile, useSorguAraligi(), false);

  const esik = Number(veri.ayarlar?.esik) || 70;
  const rapor = veri.rapor;
  const tasma = rapor?.tasma;
  const turlar = rapor?.turlar;
  const calisma = rapor?.calisma_suresi;

  return (
    <View style={stiller.ekran}>
      <View style={stiller.ustArka} />
      <ScrollView
        contentContainerStyle={stiller.icerik}
        refreshControl={
          <RefreshControl
            refreshing={yenileniyor}
            onRefresh={() => yukle(true)}
            colors={["#0F7A45"]}
            tintColor="#FFFFFF"
            progressViewOffset={kenar.top}
          />
        }
      >
      <View style={[stiller.ust, { paddingTop: kenar.top + 16 }]}>
        <Text style={stiller.kicker}>Uyarılar ve raporlar</Text>
        <Text style={stiller.baslik}>Toplama özeti</Text>
        <Text style={stiller.alt}>
          Eşik %{esik}
          {veri.ayarlar?.tur_saatleri
            ? ` · tur saatleri ${veri.ayarlar.tur_saatleri.join(", ")}`
            : ""}
        </Text>
      </View>

      <View style={stiller.govde}>
        {yukleniyor ? <ActivityIndicator color="#0F7A45" style={{ marginVertical: 20 }} /> : null}
        {hatalar.map((metin) => (
          <Text key={metin} style={stiller.hata}>
            {metin}
          </Text>
        ))}

        <Text style={stiller.bolum}>Aktif uyarılar</Text>
        {veri.uyarilar?.length ? (
          veri.uyarilar.map((kutu) => (
            <View key={kutu.kutu_id} style={stiller.uyari}>
              <KutuSatiri kutu={kutu} esik={esik} />
              <View style={stiller.uyariDugme}>
                <ToplandiDugmesi kutu={kutu} sonra={uyarilariYenile} />
              </View>
            </View>
          ))
        ) : yukleniyor ? null : (
          <View style={stiller.bos}>
            <Text style={stiller.bosYazi}>Toplanacak kutu yok</Text>
          </View>
        )}

        <Text style={stiller.bolum}>14 günlük rapor</Text>
        {rapor ? (
          <View style={stiller.kart}>
            <Metrik etiket="Ölçüm" deger={String(rapor.olcumler?.toplam ?? "—")} alt={`${rapor.olcumler?.sanal ?? 0} sanal · ${rapor.olcumler?.gercek ?? 0} gerçek`} />
            <Metrik
              etiket="Toplama"
              deger={String(rapor.toplamalar?.toplam ?? "—")}
              alt={`Doğrulanan ${rapor.toplamalar?.dogrulandi ?? 0} · sensör ${rapor.toplamalar?.sensor ?? 0} · doğrulanmayan ${rapor.toplamalar?.dogrulanmadi ?? 0}`}
            />
            <Metrik
              etiket="Taşma (kutu-gün)"
              deger={tasma ? `%${yuzdeYazi(tasma.kutu_gun_orani_yuzde)}` : "—"}
              alt={tasma ? `Hedef ≤ %${tasma.hedef_yuzde} · süre oranı %${yuzdeYazi(tasma.tasma_suresi_orani_yuzde)}` : ""}
              renk={tasma?.hedefe_ulasildi ? "#16A34A" : "#DC2626"}
            />
            <Metrik
              etiket="Rota verimliliği"
              deger={turlar?.ortalama_sure_verimliligi_yuzde == null ? "—" : `%${yuzdeYazi(turlar.ortalama_sure_verimliligi_yuzde)}`}
              alt={
                turlar
                  ? `${turlar.dolu_tur_sayisi} dolu / ${turlar.bos_tur_sayisi} boş tur · hedef ≥ %${turlar.hedef_yuzde}`
                  : ""
              }
              renk={turlar?.hedefe_ulasildi ? "#16A34A" : "#D97706"}
            />
            <Metrik
              etiket="API çalışma süresi"
              deger={calisma?.api?.sure_yuzde == null ? "—" : `%${yuzdeYazi(calisma.api.sure_yuzde)}`}
              alt={calisma ? `Hedef ≥ %${calisma.hedef_yuzde}` : ""}
              renk={calisma?.api_hedefe_ulasildi ? "#16A34A" : "#D97706"}
            />
            {rapor.not ? <Text style={stiller.not}>{rapor.not}</Text> : null}
          </View>
        ) : null}

        {rapor ? <RaporEk rapor={rapor} /> : null}

        {rapor?.cevre_ve_maliyet ? (
          <>
            <Text style={stiller.bolum}>Çevre ve maliyet</Text>
            <CevreVeMaliyet veri={rapor.cevre_ve_maliyet} gun={rapor.donem?.gun ?? 14} />
          </>
        ) : null}

        <Pressable
          accessibilityRole="button"
          style={stiller.analiz}
          onPress={() => router.push("/analiz")}
        >
          <Text style={stiller.analizYazi}>Ayrıntılı analiz (dolum hızı ve seri)</Text>
        </Pressable>

        <Text style={stiller.bolum}>Dolum hızı</Text>
        <View style={stiller.kart}>
          {(veri.hiz?.kutular || []).map((kutu) => (
            <View key={kutu.kutu_id} style={stiller.hizSatir}>
              <Text style={stiller.sira}>{kutu.sira}</Text>
              <View style={{ flex: 1 }}>
                <Text style={stiller.ad}>{kutu.ad}</Text>
                <Text style={stiller.meta}>{kutu.gercek === 1 ? "Gerçek" : "Sanal"}{kutu.aktif ? "" : " · pasif"}</Text>
              </View>
              <Text style={stiller.hiz}>
                {kutu.ortalama_dolum_hizi == null ? "—" : `${yuzdeYazi(kutu.ortalama_dolum_hizi)} p/sa`}
              </Text>
            </View>
          ))}
        </View>

        <Text style={stiller.bolum}>Günlük ortalama doluluk</Text>
        <Cubuklar
          satirlar={(veri.gunluk?.veriler || []).map((satir) => ({
            anahtar: String(satir.gun),
            etiket: satir.gun_adi,
            deger: satir.ortalama_doluluk,
          }))}
          tavan={100}
        />

        <Text style={stiller.bolum}>Saatlik ortalama doluluk</Text>
        <Cubuklar
          satirlar={saatSatirlari(veri.saatlik?.veriler)}
          tavan={100}
        />
      </View>
      </ScrollView>
    </View>
  );
}

function saatSatirlari(veriler) {
  const harita = new Map((veriler || []).map((satir) => [satir.saat, satir.ortalama_doluluk]));
  return Array.from({ length: 24 }, (_, saat) => ({
    anahtar: String(saat),
    etiket: String(saat).padStart(2, "0"),
    deger: harita.has(saat) ? harita.get(saat) : 0,
    bos: !harita.has(saat),
  }));
}

function Metrik({ etiket, deger, alt, renk = "#0F172A" }) {
  return (
    <View style={stiller.metrik}>
      <Text style={stiller.meta}>{etiket}</Text>
      <Text style={[stiller.metrikDeger, { color: renk }]}>{deger}</Text>
      {alt ? <Text style={stiller.meta}>{alt}</Text> : null}
    </View>
  );
}

const stiller = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: "#F4F7F5" },
  ustArka: { position: "absolute", top: 0, left: 0, right: 0, height: 320, backgroundColor: "#0F3D2E" },
  icerik: { flexGrow: 1, paddingBottom: 28, backgroundColor: "#F4F7F5" },
  ust: {
    backgroundColor: "#0F3D2E",
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  kicker: { color: "#A7F3D0", fontWeight: "600" },
  baslik: { color: "#FFFFFF", fontSize: 30, fontWeight: "800", marginTop: 4 },
  alt: { color: "#D1FAE5", marginTop: 6 },
  govde: { padding: 16 },
  bolum: { fontSize: 18, fontWeight: "800", color: "#0F172A", marginBottom: 10, marginTop: 8 },
  uyari: { marginBottom: 12 },
  uyariDugme: { marginTop: -16 },
  hata: { color: "#B91C1C", marginBottom: 8, fontWeight: "600" },
  bos: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, marginBottom: 12 },
  bosYazi: { color: "#64748B", fontWeight: "600" },
  kart: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 8, marginBottom: 12 },
  metrik: { paddingHorizontal: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#E2E8F0" },
  metrikDeger: { fontSize: 24, fontWeight: "800", marginVertical: 2 },
  meta: { color: "#64748B", fontSize: 12 },
  not: { color: "#64748B", padding: 10, fontSize: 12 },
  hizSatir: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10 },
  sira: { width: 24, fontWeight: "800", color: "#0F7A45" },
  ad: { fontWeight: "700", color: "#0F172A" },
  hiz: { fontWeight: "700", color: "#0F172A" },
  analiz: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: "#0F3D2E",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  analizYazi: { color: "#FFFFFF", fontWeight: "800" },
});
