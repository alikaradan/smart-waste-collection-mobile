import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ROL_ETIKET } from "../../metin";
import { cikisYap, girisYap, oturumuYukle, sifreDegistir, useOturum } from "../../oturum";

export default function Hesap() {
  const kenar = useSafeAreaInsets();
  const { yukleniyor, kullanici, dogrulanamadi, mesaj } = useOturum();

  let icerik;
  if (yukleniyor) {
    icerik = <ActivityIndicator color="#0F7A45" style={{ marginTop: 32 }} />;
  } else if (kullanici) {
    icerik = <Girisli kullanici={kullanici} />;
  } else if (dogrulanamadi) {
    icerik = (
      <View style={stiller.kart}>
        <Text style={stiller.kartBaslik}>Oturum doğrulanamadı</Text>
        <Text style={stiller.hata}>{mesaj}</Text>
        <Dugme yazi="Yeniden dene" onPress={oturumuYukle} />
        <Dugme yazi="Çıkış yap" ikincil onPress={cikisYap} />
      </View>
    );
  } else {
    icerik = <GirisFormu mesaj={mesaj} />;
  }

  return (
    <KeyboardAvoidingView style={stiller.ekran} behavior="padding">
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }} keyboardShouldPersistTaps="handled">
        <View style={[stiller.ust, { paddingTop: kenar.top + 16 }]}>
          <Text style={stiller.kicker}>Akıllı kampüs atık toplama</Text>
          <Text style={stiller.baslik}>Hesap</Text>
          <Text style={stiller.alt}>
            {kullanici ? "Oturumun açık." : "Okuma ekranları için giriş gerekmez."}
          </Text>
        </View>
        <View style={stiller.govde}>{icerik}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function GirisFormu({ mesaj }) {
  const [ad, setAd] = useState("");
  const [sifre, setSifre] = useState("");
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);

  async function gir() {
    if (bekliyor) return;
    if (!ad.trim() || !sifre) {
      setHata("Kullanıcı adı ve şifre gerekli.");
      return;
    }
    setBekliyor(true);
    setHata("");
    try {
      await girisYap(ad, sifre);
    } catch (err) {
      setHata(err.message || "Giriş yapılamadı");
      setBekliyor(false);
    }
  }

  return (
    <View style={stiller.kart}>
      <Text style={stiller.kartBaslik}>Giriş yap</Text>
      {mesaj ? <Text style={stiller.hata}>{mesaj}</Text> : null}
      <Alan
        etiket="Kullanıcı adı"
        value={ad}
        onChangeText={setAd}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
      />
      <Alan
        etiket="Şifre"
        value={sifre}
        onChangeText={setSifre}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        onSubmitEditing={gir}
      />
      {hata ? <Text style={stiller.hata}>{hata}</Text> : null}
      <Dugme yazi="Giriş yap" onPress={gir} bekliyor={bekliyor} />
    </View>
  );
}

function Girisli({ kullanici }) {
  const [cikiliyor, setCikiliyor] = useState(false);

  async function cik() {
    setCikiliyor(true);
    await cikisYap();
  }

  return (
    <>
      <View style={stiller.kart}>
        <Text style={stiller.kartBaslik}>{kullanici.ad}</Text>
        <Text style={stiller.meta}>{ROL_ETIKET[kullanici.rol] || kullanici.rol}</Text>
        <Dugme yazi="Çıkış yap" ikincil onPress={cik} bekliyor={cikiliyor} />
      </View>
      {kullanici.rol === "yonetici" ? (
        <View style={stiller.kart}>
          <Text style={stiller.kartBaslik}>Yönetim</Text>
          {[
            ["Kutular ve kapılar", "/yonetim/kutular"],
            ["Kullanıcılar", "/yonetim/kullanicilar"],
            ["Ayarlar", "/yonetim/ayarlar"],
            ["Toplamalar", "/yonetim/toplamalar"],
            ["Simülatör", "/yonetim/simulator"],
          ].map(([yazi, yol]) => (
            <Dugme key={yol} yazi={yazi} onPress={() => router.push(yol)} />
          ))}
        </View>
      ) : null}
      <SifreFormu />
    </>
  );
}

function SifreFormu() {
  const [eski, setEski] = useState("");
  const [yeni, setYeni] = useState("");
  const [tekrar, setTekrar] = useState("");
  const [hata, setHata] = useState("");
  const [onay, setOnay] = useState("");
  const [bekliyor, setBekliyor] = useState(false);

  async function kaydet() {
    setOnay("");
    if (!eski) return setHata("Eski şifreni yaz.");
    if (yeni.length < 8) return setHata("Yeni şifre en az 8 karakter olmalı.");
    if (yeni !== tekrar) return setHata("Yeni şifreler aynı değil.");
    setBekliyor(true);
    setHata("");
    try {
      await sifreDegistir(eski, yeni);
      setEski("");
      setYeni("");
      setTekrar("");
      setOnay("Şifren değiştirildi.");
    } catch (err) {
      setHata(err.message || "Şifre değiştirilemedi");
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <View style={stiller.kart}>
      <Text style={stiller.kartBaslik}>Şifre değiştir</Text>
      <Alan etiket="Eski şifre" value={eski} onChangeText={setEski} secureTextEntry autoCapitalize="none" />
      <Alan etiket="Yeni şifre" value={yeni} onChangeText={setYeni} secureTextEntry autoCapitalize="none" />
      <Alan etiket="Yeni şifre (tekrar)" value={tekrar} onChangeText={setTekrar} secureTextEntry autoCapitalize="none" />
      {hata ? <Text style={stiller.hata}>{hata}</Text> : null}
      {onay ? <Text style={stiller.onay}>{onay}</Text> : null}
      <Dugme yazi="Şifreyi değiştir" onPress={kaydet} bekliyor={bekliyor} />
    </View>
  );
}

function Alan({ etiket, ...ozellikler }) {
  return (
    <View style={stiller.alan}>
      <Text style={stiller.meta}>{etiket}</Text>
      <TextInput style={stiller.girdi} accessibilityLabel={etiket} {...ozellikler} />
    </View>
  );
}

function Dugme({ yazi, onPress, bekliyor, ikincil }) {
  return (
    <Pressable
      accessibilityRole="button"
      style={[stiller.dugme, ikincil && stiller.ikincil, bekliyor && stiller.pasif]}
      onPress={onPress}
      disabled={bekliyor}
    >
      {bekliyor ? (
        <ActivityIndicator color={ikincil ? "#0F3D2E" : "#FFFFFF"} />
      ) : (
        <Text style={[stiller.dugmeYazi, ikincil && stiller.ikincilYazi]}>{yazi}</Text>
      )}
    </Pressable>
  );
}

const stiller = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: "#F4F7F5" },
  ust: {
    backgroundColor: "#0F3D2E",
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  kicker: { color: "#A7F3D0", fontSize: 13, fontWeight: "600" },
  baslik: { color: "#FFFFFF", fontSize: 30, fontWeight: "800", marginTop: 4 },
  alt: { color: "#D1FAE5", marginTop: 6 },
  govde: { padding: 16 },
  kart: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, marginBottom: 12 },
  kartBaslik: { fontSize: 18, fontWeight: "800", color: "#0F172A" },
  meta: { color: "#64748B", fontSize: 13 },
  alan: { marginTop: 12 },
  girdi: {
    marginTop: 4,
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 16,
    color: "#0F172A",
  },
  hata: { color: "#B91C1C", fontWeight: "600", marginTop: 10 },
  onay: { color: "#0F7A45", fontWeight: "700", marginTop: 10 },
  dugme: {
    marginTop: 14,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: "#0F3D2E",
    alignItems: "center",
    justifyContent: "center",
  },
  ikincil: { backgroundColor: "#E7F0EA" },
  pasif: { opacity: 0.7 },
  dugmeYazi: { color: "#FFFFFF", fontWeight: "800", fontSize: 16 },
  ikincilYazi: { color: "#0F3D2E" },
});
