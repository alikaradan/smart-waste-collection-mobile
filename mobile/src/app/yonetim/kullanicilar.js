import { useCallback, useState } from "react";
import { Alert, Text, View } from "react-native";
import { getir, gonder, koy } from "../../api";
import { ROL_ETIKET } from "../../metin";
import { useOturum } from "../../oturum";
import { useSorgulama, YAVAS } from "../../sorgulama";
import { Alan, Dugme, Durum, onayla, SadeceYonetici, Sayfa, Secim, stil } from "../../yonetimOrtak";

const ROLLER = Object.entries(ROL_ETIKET);

export default function KullanicilarSayfasi() {
  return (
    <SadeceYonetici>
      <Kullanicilar />
    </SadeceYonetici>
  );
}

function Kullanicilar() {
  const { kullanici: ben } = useOturum();
  const [liste, setListe] = useState(null);
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);
  const [sifirlanan, setSifirlanan] = useState(null);
  const [yeniSifre, setYeniSifre] = useState("");

  const yukle = useCallback(async () => {
    try {
      const cevap = await getir("/kullanicilar");
      setListe(Array.isArray(cevap) ? cevap : []);
      setHata("");
    } catch (err) {
      setHata(err.message);
    }
  }, []);
  useSorgulama(yukle, YAVAS);

  async function degistir(ad, govde, mesaj) {
    setBekliyor(true);
    try {
      await koy(`/kullanicilar/${encodeURIComponent(ad)}`, govde);
      Alert.alert("Kaydedildi", mesaj);
      setSifirlanan(null);
      setYeniSifre("");
      // Kendi hesabıysa oturum kapandı; bu istek 401 alıp giriş ekranına götürür.
      await yukle();
    } catch (err) {
      if (err.status !== 401) Alert.alert("İşlem yapılamadı", err.message);
    } finally {
      setBekliyor(false);
    }
  }

  function sor(k, baslik, govde) {
    const kendisi = k.kullanici_adi === ben?.ad;
    onayla(
      baslik,
      kendisi ? "Bu senin hesabın, oturumun kapanacak." : `${k.kullanici_adi} hesabının oturumları kapanır.`,
      "Onayla",
      () => degistir(k.kullanici_adi, govde, k.kullanici_adi)
    );
  }

  function sifirla(k) {
    if (yeniSifre.length < 8) return Alert.alert("Şifre kısa", "En az 8 karakter olmalı.");
    sor(k, "Şifre sıfırlansın mı?", { sifre: yeniSifre });
  }

  return (
    <Sayfa baslik="Kullanıcılar" alt="Hesaplar silinmez, pasif yapılır.">
      <Durum yukleniyor={!liste && !hata} hata={hata} yenile={yukle} />
      {liste ? <YeniHesap eklendi={yukle} /> : null}
      {liste?.map((k) => {
        const kendisi = k.kullanici_adi === ben?.ad;
        const diger = k.rol === "yonetici" ? "toplayici" : "yonetici";
        return (
          <View key={k.kullanici_adi} style={stil.kart}>
            <Text style={stil.ad}>
              {k.kullanici_adi}
              {kendisi ? " (sen)" : ""}
            </Text>
            <Text style={stil.meta}>
              {ROL_ETIKET[k.rol] || k.rol} · {k.aktif ? "Aktif" : "Pasif"}
            </Text>
            <Dugme
              yazi={`${ROL_ETIKET[diger]} yap`}
              bekliyor={bekliyor}
              onPress={() => sor(k, "Rol değişsin mi?", { rol: diger })}
            />
            <Dugme
              yazi={k.aktif ? "Pasif yap" : "Geri aç"}
              renk={k.aktif ? "#B91C1C" : "#0F7A45"}
              bekliyor={bekliyor}
              onPress={() => sor(k, k.aktif ? "Pasif yapılsın mı?" : "Geri açılsın mı?", { aktif: !k.aktif })}
            />
            {kendisi ? null : sifirlanan === k.kullanici_adi ? (
              <>
                <Alan
                  etiket="Yeni şifre"
                  value={yeniSifre}
                  onChangeText={setYeniSifre}
                  secureTextEntry
                  autoCapitalize="none"
                />
                <Dugme yazi="Şifreyi kaydet" renk="#0F7A45" bekliyor={bekliyor} onPress={() => sifirla(k)} />
              </>
            ) : (
              <Dugme
                yazi="Şifre sıfırla"
                renk="#475569"
                onPress={() => {
                  setSifirlanan(k.kullanici_adi);
                  setYeniSifre("");
                }}
              />
            )}
          </View>
        );
      })}
    </Sayfa>
  );
}

function YeniHesap({ eklendi }) {
  const [acik, setAcik] = useState(false);
  const [ad, setAd] = useState("");
  const [sifre, setSifre] = useState("");
  const [rol, setRol] = useState("toplayici");
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);

  async function ekle() {
    if (!/^[a-z0-9_.-]{3,30}$/.test(ad)) {
      return setHata("Kullanıcı adı 3–30 karakter: küçük harf (Türkçe karakter olmadan), rakam, _ . -");
    }
    if (sifre.length < 8) return setHata("Şifre en az 8 karakter olmalı.");
    setBekliyor(true);
    setHata("");
    try {
      await gonder("/kullanicilar", { kullanici_adi: ad, sifre, rol });
      setAcik(false);
      setAd("");
      setSifre("");
      Alert.alert("Hesap açıldı", ad);
      eklendi();
    } catch (err) {
      setHata(err.message);
    } finally {
      setBekliyor(false);
    }
  }

  if (!acik) {
    return (
      <View style={{ marginBottom: 12 }}>
        <Dugme yazi="+ Hesap aç" renk="#0F7A45" onPress={() => setAcik(true)} />
      </View>
    );
  }
  return (
    <View style={stil.kart}>
      <Text style={stil.ad}>Yeni hesap</Text>
      <Alan etiket="Kullanıcı adı" value={ad} onChangeText={setAd} autoCapitalize="none" />
      <Alan etiket="Şifre" value={sifre} onChangeText={setSifre} secureTextEntry autoCapitalize="none" />
      <Secim secenekler={ROLLER} deger={rol} sec={setRol} />
      {hata ? <Text style={stil.hata}>{hata}</Text> : null}
      <Dugme yazi="Hesabı aç" renk="#0F7A45" bekliyor={bekliyor} onPress={ekle} />
      <Dugme yazi="Vazgeç" renk="#475569" onPress={() => setAcik(false)} />
    </View>
  );
}
