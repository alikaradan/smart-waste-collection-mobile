import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Redirect, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useOturum } from "./oturum";

// Yönetici olmayan bu sayfaları göremez; içerik hiç oluşturulmaz.
export function SadeceYonetici({ children }) {
  const { kullanici, yukleniyor } = useOturum();
  if (yukleniyor) return null;
  if (kullanici?.rol !== "yonetici") return <Redirect href="/hesap" />;
  return children;
}

export function Sayfa({ baslik, alt, children }) {
  const kenar = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={stil.ekran} behavior="padding">
      <ScrollView
        contentContainerStyle={{ paddingBottom: kenar.bottom + 28 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[stil.ust, { paddingTop: kenar.top + 8 }]}>
          <Pressable style={stil.geri} onPress={() => router.back()} accessibilityRole="button">
            <Text style={stil.geriYazi}>‹ Hesap</Text>
          </Pressable>
          <Text style={stil.baslik}>{baslik}</Text>
          {alt ? <Text style={stil.alt}>{alt}</Text> : null}
        </View>
        <View style={stil.govde}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function onayla(baslik, mesaj, dugme, yap) {
  Alert.alert(baslik, mesaj, [
    { text: "Vazgeç", style: "cancel" },
    { text: dugme, onPress: yap },
  ]);
}

export function Dugme({ yazi, onPress, bekliyor, renk = "#0F3D2E" }) {
  return (
    <Pressable
      accessibilityRole="button"
      style={[stil.dugme, { backgroundColor: renk }, bekliyor && stil.pasif]}
      onPress={onPress}
      disabled={bekliyor}
    >
      {bekliyor ? <ActivityIndicator color="#FFFFFF" /> : <Text style={stil.dugmeYazi}>{yazi}</Text>}
    </Pressable>
  );
}

export function Alan({ etiket, ...ozellikler }) {
  return (
    <View style={stil.alan}>
      <Text style={stil.meta}>{etiket}</Text>
      <TextInput style={stil.girdi} accessibilityLabel={etiket} autoCorrect={false} {...ozellikler} />
    </View>
  );
}

export function Secim({ secenekler, deger, sec }) {
  return (
    <View style={stil.secim}>
      {secenekler.map(([ad, etiket]) => (
        <Pressable
          key={String(ad)}
          accessibilityRole="button"
          accessibilityState={{ selected: deger === ad }}
          style={[stil.secenek, deger === ad && stil.secili]}
          onPress={() => sec(ad)}
        >
          <Text style={[stil.secenekYazi, deger === ad && stil.seciliYazi]}>{etiket}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Durum({ yukleniyor, hata, yenile }) {
  return (
    <>
      {yukleniyor ? <ActivityIndicator color="#0F7A45" style={{ marginVertical: 20 }} /> : null}
      {hata ? (
        <Pressable onPress={yenile}>
          <Text style={stil.hata}>{hata} Yeniden denemek için dokun.</Text>
        </Pressable>
      ) : null}
    </>
  );
}

export const stil = StyleSheet.create({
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
  kart: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, marginBottom: 12 },
  ad: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  meta: { color: "#64748B", fontSize: 13, marginTop: 4 },
  hata: { color: "#B91C1C", fontWeight: "600", marginVertical: 8 },
  alan: { marginTop: 8 },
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
  secim: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  secenek: {
    flexGrow: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "#E7F0EA",
    alignItems: "center",
    justifyContent: "center",
  },
  secili: { backgroundColor: "#0F3D2E" },
  secenekYazi: { color: "#0F3D2E", fontWeight: "700" },
  seciliYazi: { color: "#FFFFFF" },
  dugme: { minHeight: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 10 },
  dugmeYazi: { color: "#FFFFFF", fontWeight: "800", fontSize: 16 },
  pasif: { opacity: 0.7 },
});
