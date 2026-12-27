const VARSAYILAN =
  "https://api-production-c832bc00.up.railway.app";

export const API_ADRESI =
  process.env.EXPO_PUBLIC_ATIK_API_ADRESI || VARSAYILAN;

let token = null;
let oturumDustu = null;

export function tokenAyarla(yeni) {
  token = yeni || null;
}

export function oturumDustuDinle(fn) {
  oturumDustu = fn;
}

export function getir(yol) {
  return istek("GET", yol);
}

export function gonder(yol, govde, secenek) {
  return istek("POST", yol, govde, secenek);
}

export function koy(yol, govde, secenek) {
  return istek("PUT", yol, govde, secenek);
}

export function sil(yol) {
  return istek("DELETE", yol);
}

// oturumuKoru: 401 gelse de oturumu kapatma (giriş ve şifre değiştirme için).
async function istek(yontem, yol, govde, { oturumuKoru = false } = {}) {
  const kullanilanToken = token;
  const basliklar = {};
  if (kullanilanToken) basliklar.Authorization = `Bearer ${kullanilanToken}`;
  if (govde !== undefined) basliklar["Content-Type"] = "application/json";

  let cevap;
  try {
    cevap = await fetch(`${API_ADRESI}${yol}`, {
      method: yontem,
      headers: basliklar,
      body: govde === undefined ? undefined : JSON.stringify(govde),
    });
  } catch {
    const hata = new Error("Sunucuya ulaşılamadı. Bağlantını kontrol et.");
    hata.ag = true;
    throw hata;
  }

  const metin = await cevap.text();
  let veri = null;
  if (metin) {
    try {
      veri = JSON.parse(metin);
    } catch {
      veri = null;
    }
  }

  if (!cevap.ok) {
    // Eski bir token'la gönderilmiş isteğin cevabı yeni oturumu kapatmasın.
    if (cevap.status === 401 && !oturumuKoru && kullanilanToken && kullanilanToken === token) {
      oturumDustu?.();
    }
    let mesaj = hataMetni(veri, cevap.status);
    if (cevap.status === 403) mesaj = "Bu işlem için yetkiniz yok.";
    if (cevap.status === 429) {
      const bekle = Number(cevap.headers.get("Retry-After")) || 60;
      mesaj = `Çok fazla hatalı deneme. ${bekle} sn sonra tekrar dene.`;
    }
    const hata = new Error(mesaj);
    hata.status = cevap.status;
    throw hata;
  }

  return veri;
}

function hataMetni(veri, status) {
  const detail = veri && veri.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const ilk = detail[0];
    if (ilk && typeof ilk.msg === "string") return ilk.msg;
  }
  return `İstek başarısız (${status})`;
}
