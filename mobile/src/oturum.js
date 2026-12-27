import { useSyncExternalStore } from "react";
import * as SecureStore from "expo-secure-store";
import { getir, gonder, koy, oturumDustuDinle, tokenAyarla } from "./api";

const ANAHTAR = "atik_token";

let durum = { yukleniyor: true, kullanici: null, dogrulanamadi: false, mesaj: "" };
let sonaErinceFn = null;
const dinleyiciler = new Set();

function yaz(sonraki) {
  durum = { yukleniyor: false, kullanici: null, dogrulanamadi: false, mesaj: "", ...sonraki };
  dinleyiciler.forEach((fn) => fn());
}

function abone(fn) {
  dinleyiciler.add(fn);
  return () => dinleyiciler.delete(fn);
}

export function useOturum() {
  return useSyncExternalStore(abone, () => durum, () => durum);
}

export function oturumSonaErinceDinle(fn) {
  sonaErinceFn = fn;
}

// SecureStore web'de yok; orada ve depo hata verirse oturum sadece bellekte kalır.
async function depo(islem) {
  try {
    if (!(await SecureStore.isAvailableAsync())) return null;
    return await islem();
  } catch {
    return null;
  }
}

async function temizle(mesaj = "") {
  tokenAyarla(null);
  yaz({ mesaj });
  await depo(() => SecureStore.deleteItemAsync(ANAHTAR));
}

oturumDustuDinle(() => {
  // Açılışta geçersiz çıkan kayıtlı token için kullanıcıyı ekrandan koparma.
  const girisliydi = !!durum.kullanici;
  temizle("Oturumun sona erdi. Tekrar giriş yap.");
  if (girisliydi) sonaErinceFn?.();
});

export async function oturumuYukle() {
  const token = await depo(() => SecureStore.getItemAsync(ANAHTAR));
  if (!token) {
    yaz({});
    return;
  }
  tokenAyarla(token);
  yaz({ yukleniyor: true });
  try {
    const ben = await getir("/ben");
    yaz({ kullanici: { ad: ben.kullanici_adi, rol: ben.rol } });
  } catch (err) {
    // 401'de dinleyici token'ı sildi. Diğer hatalarda token saklı kalır.
    if (err.status !== 401) yaz({ dogrulanamadi: true, mesaj: err.message });
  }
}

export async function girisYap(kullaniciAdi, sifre) {
  const cevap = await gonder(
    "/giris",
    { kullanici_adi: kullaniciAdi.trim(), sifre },
    { oturumuKoru: true }
  );
  tokenAyarla(cevap.token);
  await depo(() => SecureStore.setItemAsync(ANAHTAR, cevap.token));
  yaz({ kullanici: { ad: cevap.kullanici_adi, rol: cevap.rol } });
}

export async function cikisYap() {
  try {
    await gonder("/cikis", undefined, { oturumuKoru: true });
  } catch {
    // Sunucuya ulaşılamasa da bu telefondaki oturum kapanır.
  }
  await temizle();
}

export async function sifreDegistir(eskiSifre, yeniSifre) {
  try {
    await koy(
      "/ben/sifre",
      { eski_sifre: eskiSifre, yeni_sifre: yeniSifre },
      { oturumuKoru: true }
    );
  } catch (err) {
    // 401 hem "eski şifre hatalı" hem "oturum geçersiz" olabilir: /ben ile ayır.
    if (err.status === 401) await getir("/ben");
    throw err;
  }
}
