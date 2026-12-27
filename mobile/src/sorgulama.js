import { useCallback, useEffect, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { getir } from "./api";

export const HIZLI = 5000;
export const YAVAS = 30000;

// Canlı simülasyon açık mı? GET /simulator sadece yöneticiye açık,
// o yüzden diğer kullanıcılarda hep "kapalı" kalır.
let acik = false;
const dinleyiciler = new Set();

export function simulasyonuYaz(calisiyor) {
  if (acik === !!calisiyor) return;
  acik = !!calisiyor;
  dinleyiciler.forEach((fn) => fn());
}

function abone(fn) {
  dinleyiciler.add(fn);
  return () => dinleyiciler.delete(fn);
}

export function useSorguAraligi() {
  const hizli = useSyncExternalStore(abone, () => acik, () => acik);
  return hizli ? HIZLI : YAVAS;
}

// Uygulama arka plandayken durur, önceki istek bitmeden yenisini atmaz.
function dongu(calistir, ms, hemen) {
  let zamanlayici;
  let suruyor = false;

  async function tur() {
    if (suruyor) return;
    suruyor = true;
    try {
      await calistir();
    } catch {
      // Bir sonraki turda yeniden denenir.
    } finally {
      suruyor = false;
    }
  }

  function baslat(simdi) {
    clearInterval(zamanlayici);
    if (simdi) tur();
    zamanlayici = setInterval(tur, ms);
  }

  if (AppState.currentState !== "background") baslat(hemen);
  const abonelik = AppState.addEventListener("change", (durum) => {
    if (durum === "active") baslat(true);
    else clearInterval(zamanlayici);
  });

  return () => {
    clearInterval(zamanlayici);
    abonelik.remove();
  };
}

// Sadece ekran açıkken sorgular. calistir useCallback ile sabit olmalı.
export function useSorgulama(calistir, ms, hemen = true) {
  useFocusEffect(useCallback(() => dongu(calistir, ms, hemen), [calistir, ms, hemen]));
}

// Sekme yerleşimi için: hangi ekran açık olursa olsun sorgular.
export function useAralikla(calistir, ms) {
  useEffect(() => dongu(calistir, ms, true), [calistir, ms]);
}

export function useSimulasyonTakibi(yonetici) {
  const ms = useSorguAraligi();
  const bak = useCallback(async () => {
    if (!yonetici) return simulasyonuYaz(false);
    const cevap = await getir("/simulator");
    simulasyonuYaz(cevap?.calisiyor);
  }, [yonetici]);
  useAralikla(bak, ms);
}
