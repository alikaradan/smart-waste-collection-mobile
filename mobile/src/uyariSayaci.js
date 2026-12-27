import { useSyncExternalStore } from "react";

let sayi = 0;
const dinleyiciler = new Set();

export function uyariSayisiniYaz(sonraki) {
  sayi = sonraki;
  dinleyiciler.forEach((fn) => fn());
}

function abone(fn) {
  dinleyiciler.add(fn);
  return () => dinleyiciler.delete(fn);
}

export function useUyariSayisi() {
  return useSyncExternalStore(abone, () => sayi, () => sayi);
}
