# Makoç

YKS çalışma takvimi: görevler, soru bankası/video verileri, ilerleme, tekrar bildirimleri ve deneme analizi.
Telefona uygulama gibi kurulur (Chrome → "Uygulamayı yükle"), internetsiz de açılır.

- Yayındaki uygulama: kök dizindeki `index.html` (GitHub Pages).
- Kaynak: `kaynak/` klasörü. `cal.html` uygulamanın kendisi, `sources_all.json` kitap/video verisi, `shim.js` Firebase + yapay zekâ bağlantısı.
- Yeniden derlemek için: `cd kaynak && python3 build.py fbconfig.json`, sonra `kaynak/dist/` içeriğini köke kopyala.
- Firestore kuralları: `kaynak/firestore.rules`.

## Kenan Kara 2027 canlı kataloğu

`.github/workflows/sync-kenan-2027.yml`, kanalın açık YouTube beslemesini yaklaşık 6 saatte bir kontrol eder. Yalnızca 2027 TYT–AYT geometri başlığını taşıyan dersleri alır; kanal, konu ve süre doğrulandıktan sonra `geo-v` sonuna ekler. Tanınmayan veya süresi doğrulanmayan videolar bekler. Ağ hatasında mevcut liste korunur.

Yerelde çalıştırmak için `python3 kaynak/sync_kenan_kara.py`. Kayıtlı ilerlemeyi korumak için `geo-v` listesini yeniden sıralamayın veya mevcut kimlikleri değiştirmeyin. Normal Makoç sitesi, sonradan eşitlenen dersleri `live-kenan-2027.json` üzerinden okur; bu nedenle otomatik katalog güncellemeleri ayrı bir Pages derlemesine ihtiyaç duymaz.

Paralel Plan, 2027 kampının henüz hiç başlamadığı Katı Cisimler için Kenan Kara'nın 2026 listesindeki 43–50. gün derslerini görünmeyen bir tamamlayıcı kaynak olarak kullanır. 2027 kampı aynı konuya başladığında yeni planlar yalnızca 2027 derslerini önerir; önceden kaydedilen eski derslerin kimlikleri geçerli kalır.
