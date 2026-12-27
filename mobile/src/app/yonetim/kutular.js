import { useCallback, useState } from "react";
import { Alert, Text, View } from "react-native";
import { getir, gonder, koy, sil } from "../../api";
import { KonumSecici } from "../../konumSecici";
import { TUR_ETIKET, zamanYazi } from "../../metin";
import { useSorgulama, YAVAS } from "../../sorgulama";
import { Alan, Dugme, Durum, onayla, SadeceYonetici, Sayfa, Secim, stil } from "../../yonetimOrtak";

const TURLER = Object.entries(TUR_ETIKET);

export default function KutularSayfasi() {
  return (
    <SadeceYonetici>
      <Kutular />
    </SadeceYonetici>
  );
}

function yolYazi(cevap) {
  const yol = cevap?.en_yakin_yol;
  return yol ? `En yakın yol: ${yol.ad}, ${Math.round(yol.mesafe_m)} m` : "";
}

function Kutular() {
  const [kutular, setKutular] = useState(null);
  const [kapilar, setKapilar] = useState([]);
  const [hata, setHata] = useState("");
  const [form, setForm] = useState(null);
  const [kapi, setKapi] = useState(null);
  const [bekliyor, setBekliyor] = useState(false);

  const yukle = useCallback(async () => {
    try {
      const [liste, kapiListe] = await Promise.all([getir("/kutular?pasif=true"), getir("/kapilar")]);
      setKutular(Array.isArray(liste) ? liste : []);
      setKapilar(Array.isArray(kapiListe) ? kapiListe : []);
      setHata("");
    } catch (err) {
      setHata(err.message);
    }
  }, []);
  useSorgulama(yukle, YAVAS);

  async function yap(istek, basarili) {
    setBekliyor(true);
    try {
      const cevap = await istek();
      basarili?.(cevap);
      await yukle();
    } catch (err) {
      // Konum kuralı gibi API mesajları olduğu gibi gösterilir.
      if (err.status !== 401) Alert.alert("İşlem yapılamadı", err.message);
    } finally {
      setBekliyor(false);
    }
  }

  function pasifYap(kutu) {
    onayla(
      "Kutu pasif yapılsın mı?",
      `${kutu.ad} listelerden, rotadan ve simülasyondan çıkar. Sonra geri açılabilir.`,
      "Pasif yap",
      () => yap(() => sil(`/kutular/${encodeURIComponent(kutu.kutu_id)}`))
    );
  }

  function kapiTasi(hedef, nokta) {
    setKapi(null);
    onayla(`${hedef.ad} taşınsın mı?`, "Rota ve rapor yeni konuma göre hesaplanır.", "Taşı", () =>
      yap(
        () => koy(`/kapilar/${encodeURIComponent(hedef.kapi_id)}`, nokta),
        (cevap) => Alert.alert("Kapı taşındı", yolYazi(cevap))
      )
    );
  }

  if (form) {
    return (
      <KutuFormu
        kutu={form.kutu}
        digerleri={(kutular || []).filter((k) => k.aktif && k.kutu_id !== form.kutu?.kutu_id)}
        kapilar={kapilar}
        kapat={() => setForm(null)}
        kaydedildi={(cevap) => {
          setForm(null);
          Alert.alert("Kutu kaydedildi", yolYazi(cevap));
          yukle();
        }}
      />
    );
  }

  return (
    <Sayfa baslik="Kutular" alt="Pasif kutular da listelenir.">
      <Durum yukleniyor={!kutular && !hata} hata={hata} yenile={yukle} />
      {kutular ? (
        <>
          <Dugme yazi="+ Kutu ekle" renk="#0F7A45" onPress={() => setForm({ kutu: null })} />
          <View style={{ height: 12 }} />
          {kutular.length === 0 ? <Text style={stil.meta}>Hiç kutu yok.</Text> : null}
          {kutular.map((kutu) => (
            <View key={kutu.kutu_id} style={stil.kart}>
              <Text style={stil.ad}>{kutu.ad}</Text>
              <Text style={stil.meta}>
                {kutu.kutu_id} · {TUR_ETIKET[kutu.tur] || kutu.tur} ·{" "}
                {kutu.gercek === 1 ? "Gerçek" : "Sanal"} · {kutu.aktif ? "Aktif" : "Pasif"}
              </Text>
              {kutu.pasif_zamani ? (
                <Text style={stil.meta}>Pasif yapıldı: {zamanYazi(kutu.pasif_zamani)}</Text>
              ) : null}
              <Dugme yazi="Düzenle" onPress={() => setForm({ kutu })} bekliyor={bekliyor} />
              {kutu.aktif ? (
                <Dugme yazi="Pasif yap" renk="#B91C1C" onPress={() => pasifYap(kutu)} bekliyor={bekliyor} />
              ) : (
                <Dugme
                  yazi="Geri aç"
                  renk="#0F7A45"
                  onPress={() => yap(() => gonder(`/kutular/${encodeURIComponent(kutu.kutu_id)}/aktif`))}
                  bekliyor={bekliyor}
                />
              )}
            </View>
          ))}
          <Text style={[stil.ad, { marginVertical: 8 }]}>Kapı konumları</Text>
          {kapilar.map((k) => (
            <View key={k.kapi_id} style={stil.kart}>
              <Text style={stil.ad}>{k.ad}</Text>
              <Text style={stil.meta}>
                {k.enlem.toFixed(6)}, {k.boylam.toFixed(6)}
              </Text>
              <Dugme yazi="Haritadan taşı" onPress={() => setKapi(k)} bekliyor={bekliyor} />
            </View>
          ))}
        </>
      ) : null}
      {kapi ? (
        <KonumSecici
          baslik={`${kapi.ad} konumu`}
          baslangic={{ enlem: kapi.enlem, boylam: kapi.boylam }}
          kapilar={kapilar}
          kapat={() => setKapi(null)}
          kullan={(nokta) => kapiTasi(kapi, nokta)}
        />
      ) : null}
    </Sayfa>
  );
}

function KutuFormu({ kutu, digerleri, kapilar, kapat, kaydedildi }) {
  const [kimlik, setKimlik] = useState("");
  const [ad, setAd] = useState(kutu?.ad || "");
  const [tur, setTur] = useState(kutu?.tur || "genel");
  const [gercek, setGercek] = useState(false);
  const [konum, setKonum] = useState(kutu ? { enlem: kutu.enlem, boylam: kutu.boylam } : null);
  const [haritaAcik, setHaritaAcik] = useState(false);
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);

  async function gonderForm(istek) {
    setBekliyor(true);
    setHata("");
    try {
      kaydedildi(await istek());
    } catch (err) {
      setHata(err.message);
      setBekliyor(false);
    }
  }

  function kaydet() {
    if (!ad.trim()) return setHata("Kutu adı gerekli.");
    if (!konum) return setHata("Haritadan konum seç.");
    if (kutu) {
      const degisen = {};
      if (ad.trim() !== kutu.ad) degisen.ad = ad.trim();
      if (tur !== kutu.tur) degisen.tur = tur;
      if (konum.enlem !== kutu.enlem || konum.boylam !== kutu.boylam) Object.assign(degisen, konum);
      if (!Object.keys(degisen).length) return kapat();
      return gonderForm(() => koy(`/kutular/${encodeURIComponent(kutu.kutu_id)}`, degisen));
    }
    if (!/^[A-Za-z0-9_-]{1,50}$/.test(kimlik)) {
      return setHata("Kimlikte sadece harf (Türkçe karakter olmadan), rakam, _ ve - olabilir.");
    }
    onayla("Kutu eklensin mi?", "Kutular silinemez, sadece pasif yapılabilir.", "Ekle", () =>
      gonderForm(() => gonder("/kutular", { kutu_id: kimlik, ad: ad.trim(), tur, gercek, ...konum }))
    );
  }

  return (
    <Sayfa baslik={kutu ? "Kutuyu düzenle" : "Kutu ekle"} alt={kutu?.kutu_id}>
      <View style={stil.kart}>
        {kutu ? null : (
          <Alan etiket="Kimlik (ör. kutu11)" value={kimlik} onChangeText={setKimlik} autoCapitalize="none" />
        )}
        <Alan etiket="Ad" value={ad} onChangeText={setAd} maxLength={100} />
        <Text style={stil.meta}>Tür</Text>
        <Secim secenekler={TURLER} deger={tur} sec={setTur} />
        {kutu ? null : (
          <>
            <Text style={stil.meta}>Kutu</Text>
            <Secim secenekler={[[false, "Sanal"], [true, "Gerçek"]]} deger={gercek} sec={setGercek} />
          </>
        )}
        <Text style={stil.meta}>
          Konum: {konum ? `${konum.enlem.toFixed(6)}, ${konum.boylam.toFixed(6)}` : "seçilmedi"}
        </Text>
        <Dugme yazi="Haritadan konum seç" renk="#475569" onPress={() => setHaritaAcik(true)} />
        {hata ? <Text style={stil.hata}>{hata}</Text> : null}
        <Dugme yazi="Kaydet" renk="#0F7A45" onPress={kaydet} bekliyor={bekliyor} />
        <Dugme yazi="Vazgeç" renk="#475569" onPress={kapat} />
      </View>
      {haritaAcik ? (
        <KonumSecici
          baslik="Kutu konumu"
          baslangic={konum}
          kutular={digerleri}
          kapilar={kapilar}
          kapat={() => setHaritaAcik(false)}
          kullan={(nokta) => {
            setKonum(nokta);
            setHaritaAcik(false);
          }}
        />
      ) : null}
    </Sayfa>
  );
}
