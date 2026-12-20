# Yeni Makoç · Telefon ve tablet kabul testleri

Bu belge yeni arayüzün **elle** yapılacak kabul testlerini anlatır. Yeni özellikler ayrı bir dalda hazırlanıyor. Bu belge yazılırken hiçbir senaryo çalıştırılmadı. Bütün kutular boş bırakıldı. Testi yapan kişi sonucu kendisi işaretlemelidir.

- Kapsam: alt menü (**Bugün**, **Program**, **Kaynaklar**, **Analiz**, **Koçum**), Bugün'den görev ekleme, Program kur, yapay zekâ ile kopyala-yapıştır, önizleme, geri alma koruması, konu hâkimiyeti, haftalık saat simülasyonu, Makonu yanlışlarından deneme ve klasik düzene dönüş.
- Kapsam dışı: **Makrono değişmiyor.** Makrono için yalnızca R1'deki gerileme kontrolü yapılır.
- Sonuç yazımı: her adımın yanına `[x] geçti`, `[!] kaldı` veya `[-] yapılmadı` yaz. Kalan adımlar için ekran görüntüsü ve kısa bir not ekle.

## 0. Hazırlık

### 0.1 Cihazlar

| Kod | Cihaz | Tarayıcı | Yön |
|---|---|---|---|
| T | Android telefon (yaklaşık 360–412 px genişlik) | Chrome, uygulama olarak yüklü (Chrome → "Uygulamayı yükle") | Dikey |
| B | Android tablet (yaklaşık 800 px ve üstü) | Chrome, uygulama olarak yüklü | Dikey ve yatay |

Her senaryo iki cihazda da yapılır. Telefonda sorun yoksa tabletin yalnızca yatay hâli denenebilir. Bu durumda notlara yaz.

### 0.2 Test hesabı ve veri

- Gerçek hesabını kullanma. Yalnızca test için açılmış bir hesap kullan, örneğin `test.ogrenci@example.com`.
- Kişisel veri girme. Ad, okul, telefon veya gerçek deneme sonucu yazma. Örnekler bu belgedeki sabit değerleri kullanır.
- Test öncesi **Ayarlar → Hesap ve yedek** içinden yedek al. Yedeği test bitince sil.

### 0.3 İki takvim durumu

Senaryoların çoğu iki kez yapılır. Her senaryo başında hangi takvimi kullandığını yaz.

**Boş takvim (BOŞ):** Yeni test hesabı. Hiç görev, deneme ve kaynak seçimi yok. Kitaplığım boş.

**Dolu takvim (DOLU):** Aynı test hesabına şu örnek veriler elle girilir:

| Alan | Örnek |
|---|---|
| Kitaplığım | 1 TYT Matematik soru bankası, 1 AYT Matematik video listesi, 1 TYT deneme kitabı |
| Geçmiş görevler | Son 7 günde her gün 2 görev. Yarısı tamamlandı, yarısı tamamlanmadı. |
| Bugün | 3 görev: biri tamamlandı, biri yarım, biri açık |
| Gelecek | Yarın ve sonraki gün 2'şer görev |
| Denemeler | 2 TYT genel deneme (örnek netler: 62,5 ve 68,25), 1 TYT Matematik branş denemesi (örnek: 28 net) |
| Konu ilerlemesi | TYT Matematik'te 5 konu bitti, 2 konu yarım |
| Makonu | Aynı tarayıcı profilinde en az 6 yanlış soru: 3'ü TYT Matematik, 3'ü AYT Matematik |

### 0.4 Genel başarısızlık koşulları

Bu durumlar hangi senaryoda görülürse görülsün o senaryo **kaldı** sayılır:

- Sayfa beyaz kalır, donar veya konsola hata yazdığı için bir düğme çalışmaz.
- Yatay kaydırma çubuğu çıkar ya da bir düğme ekranın dışında kalır.
- Dokunma alanı parmakla seçilemeyecek kadar küçüktür veya alt menünün arkasında kalır.
- Android klavyesi açılınca odaklanan alan klavyenin altında kalır.
- Onaylanmamış bir değişiklik takvime yazılır.
- Sayfa yenilenince veya uygulama kapatılıp açılınca onaylanmış bir değişiklik kaybolur.

---

## 1. Alt menü

**Amaç:** Beş sekme her cihazda görünür ve doğru ekranı açar.

1. Uygulamayı aç.
2. Alt menüdeki sekmeleri soldan sağa sırayla say.
3. Her sekmeye bir kez dokun.
4. Bir sekmedeyken sayfayı aşağı kaydır, sonra Android geri tuşuna bas.
5. Tableti yatay ve dikey arasında çevir.

**Beklenen sonuç**

- Sıra tam olarak **Bugün, Program, Kaynaklar, Analiz, Koçum** olur. Başka sekme yoktur.
- Seçili sekme görsel olarak belirgindir. Ekran okuyucu seçili sekmeyi bildirir.
- Her dokunuş o sekmenin ekranını açar. Alt menü kaydırma sırasında yerinde kalır ve içeriği örtmez.
- Geri tuşu uygulamayı kapatmadan önceki ekrana döner veya açık paneli kapatır.
- Yön değişince seçili sekme ve girilen veri korunur.

**Başarısızlık koşulu:** Sekme sayısı veya sırası farklıdır, bir sekme yanlış ekranı açar, alt menü son satırı örter ya da yön değişince seçili sekme sıfırlanır.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## 2. Bugün'den elle görev ekleme

**Amaç:** Kullanıcı Bugün ekranından kendi görevini ekleyebilir.

1. **Bugün** sekmesini aç.
2. Görev ekleme düğmesine dokun.
3. Örnek değerleri gir: ders `TYT Matematik`, başlık `Örnek görev – Problemler`, süre `40 dk`.
4. Kaydet.
5. Uygulamayı kapatıp yeniden aç.
6. Aynı görevi aç, süreyi `45 dk` yap ve kaydet.
7. Görevi sil.

**Beklenen sonuç**

- Görev bugünün listesinde hemen görünür. Bugünün toplam süresi 40 dk artar.
- Yeniden açılışta görev yerindedir.
- Düzenleme sonrası süre 45 dk olur, toplam 5 dk artar.
- Silince görev listeden ve toplamdan çıkar.
- BOŞ takvimde ilk görev "henüz görev yok" mesajının yerini alır.

**Başarısızlık koşulu:** Görev başka bir güne düşer, kaydedilmeden kapatılınca yine de eklenir, yeniden açılışta kaybolur, süre toplamı güncellenmez veya boş başlıkla kayıt kabul edilir.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## 3. Program kur (Makoç önersin)

**Amaç:** Seçilen günler için öneri önizlenir ve yalnızca onayla takvime yazılır.

1. **Program** sekmesini aç ve **Program kur** düğmesine dokun.
2. **Bu hafta** hazır seçimini işaretle. Günlük süreyi `180 dk` yap.
3. **Makoç önersin** seçeneğini seç.
4. Önizlemeyi incele. Önizlemedeki görev sayısını not et.
5. **İptal**'e dokun. Takvimi kontrol et.
6. 1–3. adımları tekrar yap ve bu kez **Onayla**'ya dokun.

**Beklenen sonuç**

- Önizleme gün gün görevleri ve süreleri gösterir. Hiçbir gün seçilen süreyi belirgin biçimde aşmaz.
- Yeni işler yalnızca Kitaplığım'daki kaynaklardan gelir.
- Seçilmeyen günlerdeki görevler değişmez. Tamamlanmış görevler yerinde kalır.
- İptalden sonra takvim kurulum öncesiyle aynıdır.
- Onaydan sonra takvim önizlemeyle aynıdır.
- BOŞ takvimde Kitaplığım boş olduğu için öneri yapılamadığı açıkça yazılır ve Kitaplığım'a yönlendirme vardır.

**Başarısızlık koşulu:** İptal sonrası takvimde değişiklik kalır, onay sonrası takvim önizlemeden farklıdır, Kitaplığım dışı bir kaynak eklenir, tamamlanmış bir görev taşınır veya BOŞ takvimde sessizce boş program kurulur.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## 4. Yapay zekâya kopyala ve yanıtı önizle

**Amaç:** Metin panoya kopyalanır. Yapıştırılan yanıt önizlenir, iptal edilebilir ve onaylanabilir.

1. **Program kur** içinde **Bu hafta** ve **Yapay zekâ önersin** seç.
2. **Kopyala**'ya dokun.
3. Herhangi bir not uygulamasına yapıştır ve metni oku.
4. Makoç'a dön. Aşağıdaki örnek yanıtı yapıştır. `GUN` yerine bu haftadan seçili bir günün tarihini, `KOD` yerine kopyalanan metindeki seçilebilir kodlardan birini yaz.

   ```
   {"makoc":"program","gunler":{"GUN":["KOD"]}}
   ```

5. Önizlemeyi incele ve **İptal**'e dokun.
6. Aynı yanıtı tekrar yapıştır ve **Onayla**'ya dokun.
7. Hatalı yanıtları tek tek dene:
   - `merhaba` (kutu yok)
   - `{"makoc":"program","gunler":{"GUN":["yok-boyle-kod"]}}`
   - Seçilmemiş bir günün tarihi
   - Kitaplığım'da olmayan bir kaynağın kodu

**Beklenen sonuç**

- Kopyalandı bildirimi görünür. Panodaki metin seçilen günleri, süreleri ve seçilebilir kodları içerir.
- Kopyalanan metinde ad, e-posta veya hesap kimliği yoktur.
- Geçerli yanıt önizlenir. İptal takvime yazmaz. Onay yalnızca önizlenen görevleri yazar.
- Hatalı yanıtlarda anlaşılır bir uyarı çıkar. Geçersiz kodlar alınmaz ve takvim değişmez.
- Pano izni verildiyse uygulamaya dönünce yanıt kendiliğinden okunur. İzin yoksa elle yapıştırma çalışır.

**Başarısızlık koşulu:** Pano boş kalır, metinde kişisel veri vardır, yanıt önizlenmeden takvime yazılır, iptal sonrası değişiklik kalır, geçersiz kod veya Kitaplığım dışı kaynak eklenir ya da hatalı yanıt uygulamayı kilitler.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## 5. Geri alma ve değişen takvim koruması

**Amaç:** Geri alma kurulumu kaldırır ama kurulumdan sonra değişen görevlere dokunmaz.

Bu senaryo yalnızca **DOLU** takvimle yapılır.

1. Senaryo 3'teki gibi bir program kur ve onayla.
2. Programın eklediği görevlerden birini **tamamla**.
3. Başka birinin süresini `10 dk` değiştir.
4. Bugün'den elle yeni bir görev ekle: `Örnek görev – Paragraf, 20 dk`.
5. **Geri al**'a dokun.
6. İkinci kez **Geri al**'a dokun.

**Beklenen sonuç**

- Dokunulmamış program görevleri silinir. Taşınmış görevler eski günlerine döner.
- Tamamlanan ve süresi değiştirilen görev yerinde kalır. Bildirimde kaç görevin değiştiği için yerinde kaldığı yazılır (örneğin "2 görev değiştiği için yerinde kaldı").
- Elle eklenen görev silinmez.
- İkinci geri alma "Geri alınacak kurulum yok" der ve takvimi değiştirmez.
- Programın son günü geçtikten sonra geri alma sunulmaz. Bunu sınamak için cihaz tarihini ileri alma. Yalnızca bu davranışın ekranda açıklandığını kontrol et.

**Başarısızlık koşulu:** Tamamlanmış veya düzenlenmiş görev silinir ya da eski hâline döner, elle eklenen görev silinir, bildirim kalan görev sayısını söylemez veya ikinci geri alma bir şeyi değiştirir.

| | T · DOLU | B · DOLU |
|---|---|---|
| Sonuç | [ ] | [ ] |

---

## 6. Kaynaklar

**Amaç:** Kaynak seçimi programı besler. Kaynağı çıkarmak veri silmez.

1. **Kaynaklar** sekmesini aç.
2. Bir TYT Matematik soru bankasını Kitaplığım'a ekle.
3. Kaynağı aç, bir testi tamamlandı olarak işaretle.
4. Kaynağı Kitaplığım'dan çıkar.
5. Takvimi ve ilerlemeyi kontrol et.

**Beklenen sonuç**

- Eklenen kaynak hemen Kitaplığım'da görünür ve Program kur önerilerinde kullanılabilir.
- Çıkarınca takvimdeki görevler ve işaretlenen ilerleme silinmez.
- Çıkarılan kaynak yeni program önerilerine girmez.

**Başarısızlık koşulu:** Çıkarma işlemi görev veya ilerleme siler, çıkarılan kaynak hâlâ önerilir ya da seçim yeniden açılışta kaybolur.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## 7. Analiz · Konu hâkimiyeti ve az veri

**Amaç:** Yetersiz veriyle kesin görünen bir puan gösterilmez.

1. **Analiz** sekmesini aç ve konu hâkimiyeti bölümüne git.
2. BOŞ takvimde bir ders seç.
3. DOLU takvimde TYT Matematik'i seç.
4. DOLU takvimde hiç çalışılmamış bir dersi seç, örneğin AYT Kimya.

**Beklenen sonuç**

- BOŞ takvimde ve hiç verisi olmayan derste puan yerine "henüz yeterli veri yok" anlamında bir açıklama görünür. Ne yapılırsa puan oluşacağı yazar.
- Az veriyle hesaplanan konular "az veri" olarak işaretlenir. Puan kesin bir değer gibi sunulmaz.
- DOLU takvimdeki biten 5 konu, hiç çalışılmamış konulardan ayrı görünür.
- Bu ekran takvime veya ilerlemeye hiçbir şey yazmaz.

**Başarısızlık koşulu:** Verisiz derste 0, %0 veya "zayıf" gibi kesin bir değer görünür, az veri uyarısı yoktur, bölüm boş veya hatalı kalır ya da ekranı açmak veriyi değiştirir.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## 8. Analiz · Haftalık saat simülasyonu veri yazmaz

**Amaç:** Simülasyon yalnızca tahmin gösterir.

1. Test öncesi takvimdeki görev sayısını, bu haftanın toplam süresini ve haftalık hedefleri not et.
2. Haftalık saat simülasyonunu aç.
3. Haftalık saati `20`, sonra `35`, sonra `50` yap.
4. Simülasyonu kapat.
5. Sayfayı yenile. Başka bir cihazda veya pencerede aynı hesabı aç.

**Beklenen sonuç**

- Her değişiklikte tahmin güncellenir. Sonucun yaklaşık olduğu yazar.
- Kapattıktan ve yeniledikten sonra görev sayısı, haftalık süre ve hedefler 1. adımdaki değerlerle aynıdır.
- Diğer cihazda hiçbir değişiklik görünmez.
- BOŞ takvimde simülasyon verinin az olduğunu söyler ve hata vermez.

**Başarısızlık koşulu:** Görev eklenir, taşınır veya silinir, haftalık hedef değişir, simülasyon değeri ayar olarak kaydedilir ya da değişiklik başka cihaza eşitlenir.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## 9. Koçum · Makonu yanlışlarından deneme

**Amaç:** Makonu'daki yanlış sorulardan deneme planlanır. Orijinal sorular değişmez.

Ön koşul: Makoç ve Makonu aynı tarayıcı profilinde ve aynı site kökeninde açılır.

1. Makonu'da yanlış soruların sayısını not et.
2. Makoç'ta **Koçum** sekmesini aç ve Makonu yanlışlarından deneme seçeneğine dokun.
3. Ders olarak TYT Matematik'i, soru sayısı olarak `3`'ü seç.
4. Önizlemeyi incele, sonra **İptal**'e dokun.
5. Aynı adımları tekrar yap ve **Onayla**'ya dokun.
6. Oluşan görevi aç ve Makonu'da çalışma akışını başlat.
7. Görevi Makoç'tan sil.
8. Makonu'da yanlış soruları tekrar say.

**Beklenen sonuç**

- Yalnızca seçilen dersin yanlışları kullanılır. Önizlemede soru sayısı ve tahmini süre görünür.
- İptal takvime yazmaz. Onay tek bir deneme görevi oluşturur.
- Görev Makonu'daki çalışma akışını açar.
- Görevi silmek Makonu'daki soruları silmez. 8. adımdaki sayı 1. adımdakiyle aynıdır.
- BOŞ takvimde veya hiç yanlış yokken anlaşılır bir "yanlış soru bulunamadı" mesajı görünür.
- Soru görselleri Makoç'a kopyalanmaz.

**Başarısızlık koşulu:** Başka dersin sorusu girer, istenenden fazla soru alınır, iptal sonrası görev oluşur, görev silinince Makonu'dan soru eksilir ya da yanlış yokken uygulama hata verir.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## 10. Eski düzene dönüş

**Amaç:** Klasik düzene geçiş ve geri dönüş veri kaybetmez.

1. DOLU takvimde bugünün görev sayısını ve toplam süresini not et.
2. **Ayarlar → Görünüm → Klasik düzene dön** seçeneğini aç.
3. Günlük paneli, hafta grafiklerini ve dört sekmeyi kontrol et.
4. Klasik düzende bir görevi tamamla.
5. Uygulamayı kapatıp yeniden aç.
6. Yeni düzene geri geç.
7. Diğer cihazda aynı hesabı aç ve hangi düzenin göründüğüne bak.

**Beklenen sonuç**

- Klasik düzende günlük panel, hafta grafikleri ve dört sekme görünür. Yeni alt menü görünmez.
- Görev sayısı ve toplam süre 1. adımla aynıdır.
- Klasik düzende tamamlanan görev yeni düzende de tamamlanmış görünür.
- Düzen seçimi yeniden açılışta korunur.
- Düzen tercihi cihaza özeldir. Diğer cihazın düzeni değişmez.

**Başarısızlık koşulu:** Geçişte görev veya ilerleme kaybolur, iki düzen aynı anda görünür, seçim yeniden açılışta sıfırlanır ya da düzen tercihi diğer cihaza geçer.

| | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|
| Sonuç | [ ] | [ ] | [ ] | [ ] |

---

## R1. Makrono gerileme kontrolü

Makrono bu çalışmada değişmez. Yalnızca bozulmadığı kontrol edilir.

1. DOLU takvimde Makrono'dan bir odak süresi gönder.
2. Makoç'ta süre önerisini incele.

**Beklenen sonuç:** Süre önerisi önceki sürümdeki gibi açılır ve onaylanmadan takvime yazılmaz.

**Başarısızlık koşulu:** Öneri açılmaz, yanlış göreve bağlanır veya onaysız yazılır.

| | T · DOLU | B · DOLU |
|---|---|---|
| Sonuç | [ ] | [ ] |

---

## Kısa kontrol listesi

Her satırı ilgili senaryoyu gerçekten yaptıktan sonra işaretle. Yapılmayanları `[-]` olarak bırak.

| # | Kontrol | T · BOŞ | T · DOLU | B · BOŞ | B · DOLU |
|---|---|---|---|---|---|
| 1 | Alt menü: Bugün, Program, Kaynaklar, Analiz, Koçum | [ ] | [ ] | [ ] | [ ] |
| 2 | Bugün'den elle ekleme, düzenleme, silme | [ ] | [ ] | [ ] | [ ] |
| 3 | Program kur önizleme · iptal · onay | [ ] | [ ] | [ ] | [ ] |
| 4 | Yapay zekâya kopyala, yanıtı önizle, iptal, onay, hatalı yanıt | [ ] | [ ] | [ ] | [ ] |
| 5 | Geri alma değişen görevleri korur | – | [ ] | – | [ ] |
| 6 | Kaynak çıkarmak veri silmez | [ ] | [ ] | [ ] | [ ] |
| 7 | Konu hâkimiyetinde az veri uyarısı | [ ] | [ ] | [ ] | [ ] |
| 8 | Haftalık saat simülasyonu veri yazmaz | [ ] | [ ] | [ ] | [ ] |
| 9 | Makonu yanlışlarından deneme, orijinal sorular korunur | [ ] | [ ] | [ ] | [ ] |
| 10 | Klasik düzene dönüş ve geri geçiş | [ ] | [ ] | [ ] | [ ] |
| R1 | Makrono gerileme kontrolü | – | [ ] | – | [ ] |
| G | Genel koşullar: yatay kaydırma yok, klavye alanı örtmüyor, alt menü içeriği örtmüyor | [ ] | [ ] | [ ] | [ ] |

**Test bilgisi**

- Test eden:
- Tarih:
- Uygulama sürümü veya commit:
- Telefon modeli ve Android sürümü:
- Tablet modeli ve Android sürümü:
- Notlar:
