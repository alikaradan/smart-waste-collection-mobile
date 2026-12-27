import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getir } from "../../api";
import { KutuSatiri, OzetKart } from "../../bilesenler";
import { DURUM_ETIKET, TOPLAMA_ETIKET, TUR_ETIKET, kutuSirala, yuzdeYazi, zamanYazi } from "../../metin";
import { SutunGrafik, hizYazi, yuzde } from "../../cubuklar";
import { uyariSayisiniYaz } from "../../uyariSayaci";
import { useSorgulama, useSorguAraligi } from "../../sorgulama";
import { ToplandiDugmesi } from "../../toplandi";

export default function Panel() {
  const kenar = useSafeAreaInsets();
  const [kutular, setKutular] = useState([]);
  const [esik, setEsik] = useState(70);
  const [hata, setHata] = useState("");
  const [yukleniyor, setYukleniyor] = useState(true);
  const [yenileniyor, setYenileniyor] = useState(false);
  const [seciliId, setSeciliId] = useState(null);
  const [gecmis, setGecmis] = useState(null);
  const [gecmisHata, setGecmisHata] = useState("");
  const [gecmisYukleniyor, setGecmisYukleniyor] = useState(false);
  const [saatlik, setSaatlik] = useState(null);
  const [saatlikHata, setSaatlikHata] = useState("");
  const acilanId = useRef(null);

  const yukle = useCallback(async (sessiz) => {
    if (!sessiz) setYenileniyor(true);
    try {
      const [kutuCevap, ayarCevap] = await Promise.all([
        getir("/kutular"),
        getir("/ayarlar"),
      ]);
      const liste = Array.isArray(kutuCevap) ? [...kutuCevap].sort(kutuSirala) : [];
      setKutular(liste);
      setEsik(Number(ayarCevap?.esik) || 70);
      uyariSayisiniYaz(liste.filter((kutu) => kutu.durum === "toplanmalı").length);
      setHata("");
    } catch (err) {
      setHata(err.message || "Veri alınamadı");
    } finally {
      setYukleniyor(false);
      if (!sessiz) setYenileniyor(false);
    }
  }, []);

  const sessizYukle = useCallback(() => yukle(true), [yukle]);
  useSorgulama(sessizYukle, useSorguAraligi());

  // Cevap gelene kadar başka kutu açıldıysa eski cevap yazılmaz.
  async function ayrintiYukle(id) {
    const ek = encodeURIComponent(id);
    getir(`/analiz/saatlik?tur=profil&gun=14&kutu_id=${ek}`)
      .then((cevap) => acilanId.current === id && setSaatlik(cevap?.veriler || []))
      .catch((err) => acilanId.current === id && setSaatlikHata(err.message));
    try {
      const cevap = await getir(`/kutular/${ek}/gecmis`);
      if (acilanId.current === id) setGecmis(cevap);
    } catch (err) {
      if (acilanId.current === id) setGecmisHata(err.message || "Geçmiş alınamadı");
    } finally {
      if (acilanId.current === id) setGecmisYukleniyor(false);
    }
  }

  function ac(kutu) {
    acilanId.current = kutu.kutu_id;
    setSeciliId(kutu.kutu_id);
    setGecmis(null);
    setGecmisHata("");
    setSaatlik(null);
    setSaatlikHata("");
    setGecmisYukleniyor(true);
    ayrintiYukle(kutu.kutu_id);
  }

  const secili = kutular.find((kutu) => kutu.kutu_id === seciliId);
  const toplanmali = kutular.filter((kutu) => kutu.durum === "toplanmalı").length;
  const normal = kutular.filter((kutu) => kutu.durum === "normal").length;
  const veriYok = kutular.filter((kutu) => kutu.durum === "veri yok").length;

  return (
    <View style={stiller.ekran}>
      <View style={stiller.ustArka} />
      <ScrollView
        contentContainerStyle={stiller.icerik}
        refreshControl={
          <RefreshControl
            refreshing={yenileniyor}
            onRefresh={() => yukle(false)}
            tintColor="#FFFFFF"
            colors={["#0F7A45"]}
            progressViewOffset={kenar.top}
          />
        }
      >
        <View style={[stiller.ust, { paddingTop: kenar.top + 16 }]}>
          <Text style={stiller.kicker}>Akıllı kampüs atık toplama</Text>
          <Text style={stiller.baslik}>Canlı doluluk</Text>
          <Text style={stiller.alt}>Uyarı eşiği %{esik}. Aşağı çekerek yenile.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={stiller.kartSerit}>
            <OzetKart etiket="Toplam kutu" deger={String(kutular.length)} renk="#0F172A" />
            <OzetKart
              etiket="Toplanmalı"
              deger={String(toplanmali)}
              renk="#DC2626"
              alt={toplanmali ? "Eşik aşıldı" : "Kritik yok"}
            />
            <OzetKart etiket="Normal" deger={String(normal)} renk="#16A34A" />
            <OzetKart etiket="Veri yok" deger={String(veriYok)} renk="#64748B" />
          </ScrollView>
        </View>

        <View style={stiller.govde}>
          {yukleniyor ? <ActivityIndicator color="#0F7A45" style={{ marginTop: 32 }} /> : null}
          {hata ? (
            <Pressable style={stiller.hataKutu} onPress={() => yukle(false)}>
              <Text style={stiller.hata}>{hata}</Text>
              <Text style={stiller.hataAlt}>Yeniden dene</Text>
            </Pressable>
          ) : null}
          {kutular.map((kutu) => (
            <Pressable key={kutu.kutu_id} onPress={() => ac(kutu)}>
              <KutuSatiri kutu={kutu} esik={esik} />
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <Modal visible={!!secili} animationType="slide" transparent onRequestClose={() => setSeciliId(null)}>
        <View style={stiller.perde}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSeciliId(null)}
            accessibilityLabel="Kapat"
          />
          <View style={stiller.sayfa}>
            <ScrollView contentContainerStyle={stiller.sayfaIc}>
            {secili ? (
              <>
                <Text style={stiller.sayfaBaslik}>{secili.ad}</Text>
                <Text style={stiller.sayfaMeta}>
                  {TUR_ETIKET[secili.tur] || secili.tur} · {secili.gercek === 1 ? "Gerçek kutu" : "Sanal kutu"}
                </Text>
                <Text style={stiller.sayfaMeta}>
                  {DURUM_ETIKET[secili.durum] || secili.durum}
                  {" · "}
                  {secili.doluluk == null ? "ölçüm yok" : `%${yuzdeYazi(secili.doluluk)}`}
                </Text>
                <Text style={stiller.sayfaMeta}>Son ölçüm: {zamanYazi(secili.zaman)}</Text>
                <Text style={stiller.sayfaMeta}>
                  Son toplama:{" "}
                  {secili.son_toplama
                    ? `${zamanYazi(secili.son_toplama.zaman)} · ${
                        TOPLAMA_ETIKET[secili.son_toplama.durum] || secili.son_toplama.durum
                      }`
                    : "son 24 saatte yok"}
                </Text>
                <Text style={stiller.grafikBaslik}>Son 24 saat</Text>
                {gecmisYukleniyor ? <ActivityIndicator color="#0F7A45" /> : null}
                {gecmisHata ? <Text style={stiller.hata}>{gecmisHata}</Text> : null}
                {gecmis && gecmis.olcum_sayisi === 0 ? (
                  <Text style={stiller.sayfaMeta}>Bu aralıkta ölçüm yok.</Text>
                ) : null}
                {gecmis?.olcumler?.length ? <GecmisGrafik olcumler={gecmis.olcumler} esik={esik} /> : null}
                <Text style={stiller.grafikBaslik}>Saatlik örüntü (14 gün ortalaması)</Text>
                {saatlikHata ? <Text style={stiller.hata}>{saatlikHata}</Text> : null}
                {!saatlik && !saatlikHata ? <ActivityIndicator color="#0F7A45" /> : null}
                {saatlik && !saatlik.length ? (
                  <Text style={stiller.sayfaMeta}>Bu kutu için veri yok.</Text>
                ) : null}
                {saatlik?.length ? <SaatlikGrafik veriler={saatlik} /> : null}
                <ToplandiDugmesi
                  kutu={secili}
                  sonra={(oturumDustu) => {
                    if (oturumDustu) setSeciliId(null);
                    else {
                      yukle(true);
                      ayrintiYukle(secili.kutu_id);
                    }
                  }}
                />
                <Pressable style={stiller.kapat} onPress={() => setSeciliId(null)}>
                  <Text style={stiller.kapatYazi}>Kapat</Text>
                </Pressable>
              </>
            ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Sık ölçümde son 24 kayıt birkaç dakika eder; her saatin son ölçümü alınır.
function GecmisGrafik({ olcumler, esik }) {
  const saatler = new Map(olcumler.map((o) => [String(o.zaman).slice(0, 13), o]));
  const sutunlar = [...saatler.values()].map((o) => ({
    anahtar: String(o.id),
    deger: Number(o.doluluk),
    renk: Number(o.doluluk) >= esik ? "#DC2626" : "#16A34A",
  }));
  const saat = (o) => String(o.zaman).slice(11, 16);
  return (
    <SutunGrafik
      sutunlar={sutunlar}
      tavan={100}
      altEtiketler={[saat(olcumler[0]), saat(olcumler[olcumler.length - 1])]}
    />
  );
}

function SaatlikGrafik({ veriler }) {
  const saatler = new Map(veriler.map((v) => [v.saat, v]));
  const sutunlar = (alan) =>
    Array.from({ length: 24 }, (_, saat) => ({
      anahtar: String(saat),
      deger: saatler.get(saat)?.[alan] ?? null,
    }));
  const enBuyuk = (alan) => Math.max(0, ...veriler.map((v) => v[alan] ?? 0));
  const eksen = ["00", "06", "12", "18", "23"];
  return (
    <>
      <Text style={stiller.sayfaMeta}>Doluluk (en yüksek {yuzde(enBuyuk("ortalama_doluluk"))})</Text>
      <SutunGrafik sutunlar={sutunlar("ortalama_doluluk")} tavan={100} altEtiketler={eksen} />
      <Text style={stiller.sayfaMeta}>Dolum hızı (en yüksek {hizYazi(enBuyuk("ortalama_dolum_hizi"))})</Text>
      <SutunGrafik sutunlar={sutunlar("ortalama_dolum_hizi")} altEtiketler={eksen} />
    </>
  );
}

const stiller = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: "#F4F7F5" },
  ustArka: { position: "absolute", top: 0, left: 0, right: 0, height: 320, backgroundColor: "#0F3D2E" },
  icerik: { flexGrow: 1, paddingBottom: 28, backgroundColor: "#F4F7F5" },
  ust: {
    backgroundColor: "#0F3D2E",
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  kicker: { color: "#A7F3D0", fontSize: 13, fontWeight: "600" },
  baslik: { color: "#FFFFFF", fontSize: 30, fontWeight: "800", marginTop: 4 },
  alt: { color: "#D1FAE5", marginTop: 6, marginBottom: 16 },
  kartSerit: { marginHorizontal: -4 },
  govde: { padding: 16 },
  hataKutu: {
    backgroundColor: "#FEF2F2",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  hata: { color: "#B91C1C", fontWeight: "700" },
  hataAlt: { color: "#B91C1C", marginTop: 4 },
  perde: { flex: 1, backgroundColor: "rgba(15,23,42,0.45)", justifyContent: "flex-end" },
  sayfa: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
  },
  sayfaIc: { padding: 20, paddingBottom: 28 },
  sayfaBaslik: { fontSize: 22, fontWeight: "800", color: "#0F172A" },
  sayfaMeta: { color: "#475569", marginTop: 6 },
  grafikBaslik: { marginTop: 16, marginBottom: 8, fontWeight: "700", color: "#0F172A" },
  kapat: {
    marginTop: 18,
    backgroundColor: "#0F3D2E",
    borderRadius: 14,
    alignItems: "center",
    paddingVertical: 14,
  },
  kapatYazi: { color: "#FFFFFF", fontWeight: "700" },
});
