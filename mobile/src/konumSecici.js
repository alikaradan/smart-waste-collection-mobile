import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { getir } from "./api";
import { HARITA_HTML } from "./haritaHtml";
import { Dugme } from "./yonetimOrtak";

// Tam ekran harita: dokunulan noktayı { enlem, boylam } olarak döndürür.
export function KonumSecici({ baslik, baslangic, kutular = [], kapilar = [], kullan, kapat }) {
  const kenar = useSafeAreaInsets();
  const webRef = useRef(null);
  const [hazir, setHazir] = useState(false);
  const [zemin, setZemin] = useState(null);
  const [nokta, setNokta] = useState(baslangic);
  const [hata, setHata] = useState("");
  const kaynak = useMemo(() => ({ html: HARITA_HTML }), []);

  useEffect(() => {
    let iptal = false;
    Promise.all([getir("/kampus-siniri"), getir("/yol-agi")])
      .then(([sinir, yol]) => !iptal && setZemin({ sinir, yollar: yol?.yollar || [] }))
      .catch((err) => !iptal && setHata(err.message));
    return () => {
      iptal = true;
    };
  }, []);

  const gonder = useCallback(() => {
    const veri = {
      sinir: zemin?.sinir,
      yollar: zemin?.yollar,
      kutular,
      kapilar,
      cizgi: [],
      sigdir: true,
      secim: true,
      secili: nokta,
    };
    const json = JSON.stringify(veri).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    webRef.current?.injectJavaScript(`window.guncelle && window.guncelle(${json}); true;`);
  }, [zemin, kutular, kapilar, nokta]);

  useEffect(() => {
    if (hazir && zemin) gonder();
  }, [hazir, zemin, gonder]);

  return (
    <Modal visible animationType="slide" onRequestClose={kapat}>
      <View style={[stiller.ust, { paddingTop: kenar.top + 10 }]}>
        <Text style={stiller.baslik}>{baslik}</Text>
        <Text style={stiller.alt}>Haritada noktaya dokun. Yol kenarında olmalı.</Text>
        {hata ? <Text style={stiller.hata}>{hata}</Text> : null}
      </View>
      <WebView
        ref={webRef}
        style={{ flex: 1 }}
        originWhitelist={["*"]}
        source={kaynak}
        javaScriptEnabled
        domStorageEnabled
        onMessage={(olay) => {
          try {
            const mesaj = JSON.parse(olay.nativeEvent.data);
            if (mesaj.hata) setHata(mesaj.hata);
            if (mesaj.hazir) setHazir(true);
            if (mesaj.secim) setNokta(mesaj.secim);
          } catch {
            // Harita dışı mesajlar yok sayılır.
          }
        }}
      />
      <View style={[stiller.altKisim, { paddingBottom: kenar.bottom + 12 }]}>
        <Text style={stiller.koordinat}>
          {nokta ? `${nokta.enlem.toFixed(6)}, ${nokta.boylam.toFixed(6)}` : "Henüz nokta seçilmedi"}
        </Text>
        {nokta ? <Dugme yazi="Bu konumu kullan" onPress={() => kullan(nokta)} /> : null}
        <Dugme yazi="Vazgeç" renk="#475569" onPress={kapat} />
      </View>
    </Modal>
  );
}

const stiller = StyleSheet.create({
  ust: { backgroundColor: "#0F3D2E", paddingHorizontal: 20, paddingBottom: 14 },
  baslik: { color: "#FFFFFF", fontSize: 20, fontWeight: "800" },
  alt: { color: "#D1FAE5", marginTop: 4 },
  hata: { color: "#FECACA", marginTop: 4, fontWeight: "700" },
  altKisim: { padding: 12, backgroundColor: "#FFFFFF" },
  koordinat: { textAlign: "center", color: "#0F172A", fontWeight: "700" },
});
