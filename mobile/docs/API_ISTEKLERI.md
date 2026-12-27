# API istekleri

## Simülasyon durumu herkese açık okunabilsin
- **Ne lazım:** `calisiyor` bilgisinin giriş yapmadan ve toplayıcı hesabıyla okunabilmesi.
- **Neden:** `GET /simulator` sadece yöneticiye açık. Simülasyon açıkken listelerin 5 sn'de bir yenilenmesi gerekiyor; uygulama bunu diğer kullanıcılar için bilemiyor, onlar 30 sn'de bir görüyor.
- **Hangi ekran:** Panel, Harita, Raporlar.
