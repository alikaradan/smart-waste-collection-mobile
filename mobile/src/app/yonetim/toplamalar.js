import { useCallback, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { getir } from "../../api";
import { TOPLAMA_ETIKET, yuzdeYazi, zamanYazi } from "../../metin";
import { useSorgulama, YAVAS } from "../../sorgulama";
import { Durum, SadeceYonetici, Sayfa, Secim, stil } from "../../yonetimOrtak";

const GUNLER = [[1, "1 gün"], [7, "7 gün"], [14, "14 gün"], [30, "30 gün"]];
const DURUMLAR = [["", "Tümü"], ...Object.entries(TOPLAMA_ETIKET)];
const RENK = { dogrulandi: "#0F7A45", sensor: "#1D4ED8", dogrulanmadi: "#B45309" };

export default function ToplamalarSayfasi() {
  return (
    <SadeceYonetici>
      <Toplamalar />
    </SadeceYonetici>
  );
}

function Toplamalar() {
  const [gun, setGun] = useState(1);
  const [durum, setDurum] = useState("");
  const [kutuId, setKutuId] = useState("");
  const [kutular, setKutular] = useState([]);
  const [sonuc, setSonuc] = useState({ yol: "", veri: null, hata: "" });
  const yol = `/toplamalar?gun=${gun}${durum ? `&durum=${durum}` : ""}${
    kutuId ? `&kutu_id=${encodeURIComponent(kutuId)}` : ""
  }`;
  // Süzgeç değiştikten sonra gelen eski cevap yazılmaz.
  const guncelYol = useRef(yol);
  useEffect(() => {
    guncelYol.current = yol;
  }, [yol]);

  useEffect(() => {
    getir("/kutular?pasif=true")
      .then((liste) => setKutular(Array.isArray(liste) ? liste : []))
      .catch(() => {});
  }, []);

  const yukle = useCallback(async () => {
    try {
      const veri = await getir(yol);
      if (guncelYol.current === yol) setSonuc({ yol, veri, hata: "" });
    } catch (err) {
      if (guncelYol.current === yol) setSonuc({ yol, veri: null, hata: err.message });
    }
  }, [yol]);
  useSorgulama(yukle, YAVAS);

  const adlar = new Map(kutular.map((k) => [k.kutu_id, k.ad]));
  const veri = sonuc.yol === yol ? sonuc.veri : null;
  const hata = sonuc.yol === yol ? sonuc.hata : "";
  const ozet = veri?.ozet;

  return (
    <Sayfa baslik="Toplamalar" alt="Sensör ve “Toplandı” kayıtları">
      <Secim secenekler={GUNLER} deger={gun} sec={setGun} />
      <Secim secenekler={DURUMLAR} deger={durum} sec={setDurum} />
      <Secim
        secenekler={[["", "Bütün kutular"], ...kutular.map((k) => [k.kutu_id, k.kutu_id])]}
        deger={kutuId}
        sec={setKutuId}
      />
      <View style={{ height: 12 }} />
      <Durum yukleniyor={!veri && !hata} hata={hata} yenile={yukle} />
      {ozet ? (
        <View style={stil.kart}>
          <Text style={stil.ad}>Toplam {ozet.toplam}</Text>
          <Text style={stil.meta}>
            Doğrulandı {ozet.dogrulandi} · Sensör {ozet.sensor} · Doğrulanmadı {ozet.dogrulanmadi}
          </Text>
        </View>
      ) : null}
      {veri && !veri.toplamalar?.length ? <Text style={stil.meta}>Bu süzgeçte toplama yok.</Text> : null}
      {veri?.toplamalar?.map((t) => (
        <View key={`${t.kutu_id}-${t.zaman}`} style={stil.kart}>
          <Text style={stil.ad}>{adlar.get(t.kutu_id) || t.kutu_id}</Text>
          <Text style={[stil.meta, { color: RENK[t.durum], fontWeight: "700" }]}>
            {TOPLAMA_ETIKET[t.durum] || t.durum}
          </Text>
          <Text style={stil.meta}>{zamanYazi(t.zaman)}</Text>
          {t.sensor ? (
            <Text style={stil.meta}>
              Sensör: %{yuzdeYazi(t.sensor.once.doluluk)} → %{yuzdeYazi(t.sensor.sonra.doluluk)}
            </Text>
          ) : null}
          {t.butonlar?.length ? (
            <Text style={stil.meta}>Basan: {t.butonlar.map((b) => b.kullanici_adi).join(", ")}</Text>
          ) : null}
        </View>
      ))}
    </Sayfa>
  );
}
