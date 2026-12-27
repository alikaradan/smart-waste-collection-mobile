export const HARITA_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; background: #E7F0EA; }
    .leaflet-popup-content { margin: 10px 12px; font-family: -apple-system, Segoe UI, sans-serif; font-size: 14px; line-height: 1.35; }
    .leaflet-popup-content b { font-size: 15px; }
    .topla { display: block; width: 100%; min-height: 44px; margin-top: 8px; border: 0; border-radius: 10px; background: #0F7A45; color: #fff; font-size: 15px; font-weight: 700; }
    .gercek { display: flex; align-items: center; justify-content: center; box-sizing: border-box; width: 32px; height: 32px; border-radius: 50%; border: 4px solid #0F172A; box-shadow: 0 0 0 3px #FACC15; color: #fff; font-size: 14px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var harita, sinir, yollar, pinler, kapilar, rotaCizgi, ilk = true;
    var isaretler = {}, izler = {}, secimAcik = false, secilen;

    // Aynı veri tekrar gelirse katmanı yeniden çizme (açık popup kapanmasın).
    function degisti(ad, veri) {
      var iz = JSON.stringify(veri);
      if (izler[ad] === iz) return false;
      izler[ad] = iz;
      return true;
    }

    function topla(dugme) {
      bildir({ toplandi: dugme.getAttribute("data-id") });
      harita.closePopup();
    }

    function kacis(metin) {
      return String(metin == null ? "" : metin).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }

    function bildir(olay) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(olay));
      }
    }

    function hazirla() {
      if (typeof L === "undefined") {
        bildir({ hazir: false, hata: "Harita kütüphanesi yüklenemedi" });
        return;
      }
      harita = L.map("map", { zoomControl: true, attributionControl: true }).setView([40.9517, 29.3906], 16);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap"
      }).addTo(harita);
      sinir = L.layerGroup().addTo(harita);
      yollar = L.layerGroup().addTo(harita);
      rotaCizgi = L.layerGroup().addTo(harita);
      pinler = L.layerGroup().addTo(harita);
      kapilar = L.layerGroup().addTo(harita);
      setTimeout(function () { harita.invalidateSize(); }, 250);
      bildir({ hazir: true });
    }

    window.guncelle = function (veri) {
      if (!harita) return;
      if (veri.sinir && degisti("sinir", veri.sinir)) {
        sinir.clearLayers();
        L.geoJSON(veri.sinir, {
          style: { color: "#0F3D2E", weight: 2, fillColor: "#15803D", fillOpacity: 0.06 }
        }).addTo(sinir);
      }
      if (veri.yollar && degisti("yollar", veri.yollar)) {
        yollar.clearLayers();
        veri.yollar.forEach(function (yol) {
          if (!yol.cizgi || !yol.cizgi.length) return;
          L.polyline(yol.cizgi, { color: "#64748B", weight: 3, opacity: 0.75 }).addTo(yollar);
        });
      }
      if (degisti("kapilar", veri.kapilar)) {
        kapilar.clearLayers();
        (veri.kapilar || []).forEach(function (kapi) {
          L.circleMarker([kapi.enlem, kapi.boylam], {
            radius: 7, color: "#1E3A8A", weight: 2, fillColor: "#60A5FA", fillOpacity: 1
          }).bindPopup("<b>" + kacis(kapi.ad) + "</b><br>Giriş / çıkış kapısı").addTo(kapilar);
        });
      }
      var noktalar = [], gorulen = {};
      (veri.kutular || []).forEach(function (kutu) {
        var renk = kutu.durum === "toplanmalı" ? "#DC2626" : kutu.durum === "veri yok" ? "#94A3B8" : "#16A34A";
        var doluluk = kutu.doluluk == null ? "Ölçüm yok" : "%" + String(kutu.doluluk).replace(".", ",");
        var html = "<b>" + kacis(kutu.ad) + "</b><br>" +
          kacis(kutu.durumEtiket) + " · " + kacis(doluluk) + "<br>" +
          kacis(kutu.turEtiket) + " · " + (kutu.gercek ? "Gerçek kutu" : "Sanal kutu") + "<br>" +
          kacis(kutu.zamanEtiket) +
          (kutu.toplamaEtiket ? "<br>Son toplama: " + kacis(kutu.toplamaEtiket) : "") +
          (veri.toplayabilir ? '<button class="topla" data-id="' + kacis(kutu.kutu_id) + '" onclick="topla(this)">Toplandı</button>' : "");
        var yer = [kutu.enlem, kutu.boylam];
        var kayit = isaretler[kutu.kutu_id];
        var gercek = kutu.gercek === 1;
        if (!kayit) {
          var isaret = gercek
            ? L.marker(yer, { zIndexOffset: 1000 })
            : L.circleMarker(yer, { radius: 10, color: "#ffffff", weight: 2, fillOpacity: 0.95 });
          isaret.bindPopup(html, {
            autoPanPaddingTopLeft: L.point(20, 120),
            autoPanPaddingBottomRight: L.point(20, 130)
          }).addTo(pinler);
          kayit = isaretler[kutu.kutu_id] = { isaret: isaret, html: html };
        } else {
          kayit.isaret.setLatLng(yer);
          if (kayit.html !== html) {
            kayit.isaret.setPopupContent(html);
            kayit.html = html;
          }
        }
        if (kayit.renk !== renk) {
          kayit.renk = renk;
          if (gercek) {
            kayit.isaret.setIcon(L.divIcon({
              className: "",
              html: '<div class="gercek" style="background:' + renk + '">★</div>',
              iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -18]
            }));
          } else {
            kayit.isaret.setStyle({ fillColor: renk });
          }
        }
        gorulen[kutu.kutu_id] = true;
        noktalar.push(yer);
      });
      Object.keys(isaretler).forEach(function (id) {
        if (gorulen[id]) return;
        pinler.removeLayer(isaretler[id].isaret);
        delete isaretler[id];
      });
      // Harita sadece rota değişince ya da kutular ilk geldiğinde kaydırılır.
      if (degisti("cizgi", veri.cizgi)) {
        rotaCizgi.clearLayers();
        if (veri.cizgi && veri.cizgi.length > 1) {
          var cizgi = L.polyline(veri.cizgi, { color: "#6D28D9", weight: 5, opacity: 0.92, interactive: false }).addTo(rotaCizgi);
          harita.fitBounds(cizgi.getBounds(), { padding: [36, 36] });
          Object.keys(isaretler).forEach(function (id) {
            if (isaretler[id].isaret.bringToFront) isaretler[id].isaret.bringToFront();
          });
        }
      }
      if (ilk && veri.sigdir && noktalar.length) {
        harita.fitBounds(noktalar, { padding: [36, 36] });
        ilk = false;
      }
      if (veri.secim) {
        if (!secimAcik) {
          secimAcik = true;
          harita.on("click", function (olay) {
            bildir({ secim: { enlem: Number(olay.latlng.lat.toFixed(6)), boylam: Number(olay.latlng.lng.toFixed(6)) } });
          });
        }
        if (veri.secili) {
          var secilenYer = [veri.secili.enlem, veri.secili.boylam];
          if (!secilen) {
            secilen = L.circleMarker(secilenYer, {
              radius: 13, color: "#6D28D9", weight: 5, fillColor: "#FFFFFF", fillOpacity: 0.9, interactive: false
            }).addTo(harita);
          } else {
            secilen.setLatLng(secilenYer);
          }
        }
      }
      harita.invalidateSize();
    };

    hazirla();
  </script>
</body>
</html>`;
