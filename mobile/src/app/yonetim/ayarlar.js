import { useCallback, useState } from "react";
import { Alert, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { getir, koy } from "../../api";
import { zamanYazi } from "../../metin";
import { Alan, Dugme, Durum, onayla, SadeceYonetici, Sayfa, stil } from "../../yonetimOrtak";

export default function AyarlarSayfasi() {
  return (
    <SadeceYonetici>
      <Ayarlar />
    </SadeceYonetici>
  );
}

const formYap = (a) => ({
  esik: String(a.esik).replace(".", ","),
  saatler: (a.tur_saatleri || []).join(", "),
  pencere: String(a.toplama_eslesme_dk),
});

// Geçerliyse API gövdesini, değilse hata metnini döndürür.
function coz(form) {
  const esik = Number(form.esik.replace(",", "."));
  if (!form.esik.trim() || !(esik >= 1 && esik <= 100)) return { hata: "Eşik 1–100 arasında olmalı." };
  const parcalar = form.saatler.split(/[,\s]+/).filter(Boolean);
  const saatler = parcalar.map(Number);
  if (
    saatler.length < 1 ||
    saatler.length > 6 ||
    new Set(saatler).size !== saatler.length ||
    saatler.some((s) => !Number.isInteger(s) || s < 0 || s > 23)
  ) {
    return { hata: "Tur saatleri: 0–23 arası, birbirinden farklı 1–6 saat (ör. 8, 16)." };
  }
  const pencere = Number(form.pencere);
  if (!Number.isInteger(pencere) || pencere < 1 || pencere > 120) {
    return { hata: "Eşleşme penceresi 1–120 dakika olmalı." };
  }
  return { govde: { esik, tur_saatleri: saatler.sort((a, b) => a - b), toplama_eslesme_dk: pencere } };
}

function Ayarlar() {
  const [ayar, setAyar] = useState(null);
  const [form, setForm] = useState(null);
  const [hata, setHata] = useState("");
  const [formHata, setFormHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);

  const yukle = useCallback(async () => {
    try {
      const cevap = await getir("/ayarlar");
      setAyar(cevap);
      setForm(formYap(cevap));
      setHata("");
    } catch (err) {
      setHata(err.message);
    }
  }, []);

  // Yazarken değerler değişmesin diye sadece açılışta okunur.
  useFocusEffect(
    useCallback(() => {
      yukle();
    }, [yukle])
  );

  async function gonderAyar(govde) {
    setBekliyor(true);
    try {
      const cevap = await koy("/ayarlar", govde);
      setAyar(cevap);
      setForm(formYap(cevap));
      Alert.alert("Ayarlar kaydedildi");
    } catch (err) {
      if (err.status !== 401) setFormHata(err.message);
    } finally {
      setBekliyor(false);
    }
  }

  function kaydet() {
    const { govde, hata: sorun } = coz(form);
    setFormHata(sorun || "");
    if (sorun) return;
    const degisen = Object.fromEntries(
      Object.entries(govde).filter(([ad, deger]) => String(deger) !== String(ayar[ad]))
    );
    if (!Object.keys(degisen).length) return setFormHata("Değişen bir ayar yok.");
    onayla(
      "Ayarlar değişsin mi?",
      "Hemen geçerli olur; web paneli ve geçmiş rapor da yeni değerlere göre hesaplanır.",
      "Kaydet",
      () => gonderAyar(degisen)
    );
  }

  const alan = (ad) => (deger) => setForm({ ...form, [ad]: deger });

  return (
    <Sayfa baslik="Ayarlar" alt="Uyarı eşiği, tur saatleri, eşleşme penceresi">
      <Durum yukleniyor={!form && !hata} hata={hata} yenile={yukle} />
      {form ? (
        <View style={stil.kart}>
          <Alan etiket="Uyarı eşiği (%)" value={form.esik} onChangeText={alan("esik")} keyboardType="decimal-pad" />
          <Alan
            etiket="Tur saatleri (virgülle)"
            value={form.saatler}
            onChangeText={alan("saatler")}
            keyboardType="numbers-and-punctuation"
          />
          <Alan
            etiket="“Toplandı” eşleşme penceresi (dk)"
            value={form.pencere}
            onChangeText={alan("pencere")}
            keyboardType="number-pad"
          />
          {formHata ? <Text style={stil.hata}>{formHata}</Text> : null}
          <Dugme yazi="Kaydet" renk="#0F7A45" bekliyor={bekliyor} onPress={kaydet} />
          <Dugme
            yazi="Varsayılanları yaz (70 · 8, 16 · 15)"
            renk="#475569"
            onPress={() => setForm({ esik: "70", saatler: "8, 16", pencere: "15" })}
          />
          <Text style={stil.meta}>
            {ayar.guncelleme
              ? `Son değişiklik: ${ayar.guncelleyen} · ${zamanYazi(ayar.guncelleme)}`
              : "Henüz değiştirilmedi."}
          </Text>
        </View>
      ) : null}
    </Sayfa>
  );
}
